import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { isClerkAPIResponseError, useSSO } from '@clerk/expo';

WebBrowser.maybeCompleteAuthSession();

/** Android: pre-load the browser so the Google sheet opens faster. */
function useWarmUpBrowser() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    WebBrowser.warmUpAsync().catch(() => {});
    return () => {
      WebBrowser.coolDownAsync().catch(() => {});
    };
  }, []);
}

/** Prefer Clerk's own error detail over the generic "Request failed with status …". */
function getErrorMessage(e: unknown): string {
  if (isClerkAPIResponseError(e)) {
    const first = e.errors[0];
    if (first) return first.longMessage ?? first.message;
  }
  return e instanceof Error ? e.message : 'Google sign-in failed. Please try again.';
}

export function useGoogleSignIn() {
  useWarmUpBrowser();
  const { startSSOFlow } = useSSO();

  // useSSO returns a new startSSOFlow each render; keep the latest in a ref so
  // `signIn` keeps a stable identity and callbacks depending on it don't re-run.
  const startSSOFlowRef = useRef(startSSOFlow);
  startSSOFlowRef.current = startSSOFlow;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const signIn = useCallback(async () => {
    // Guard against double-taps before React has re-rendered the disabled button.
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setError(null);
    try {
      const { createdSessionId, setActive, authSessionResult } = await startSSOFlowRef.current({
        strategy: 'oauth_google',
        // Must match the allowlisted redirect in Clerk: focusportal://sso-callback
        redirectUrl: Linking.createURL('sso-callback', { scheme: 'focusportal' }),
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      } else if (!authSessionResult) {
        // Clerk wasn't ready yet, or the flow couldn't start.
        setError('Sign-in is still loading. Please try again.');
      } else if (authSessionResult.type === 'success') {
        // User finished Google, but Clerk didn't produce an activatable session
        // (e.g. extra verification is required in the Clerk dashboard).
        setError('Google sign-in could not be completed. Please try again.');
      }
      // Otherwise the user closed/dismissed the sheet: nothing to do.
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  return { signIn, loading, error };
}
