import { useCallback, useMemo } from 'react';
import { useIdTokenAuthRequest } from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import type { GoogleAuth } from './googleAuth.types';

WebBrowser.maybeCompleteAuthSession();

export function useGoogleAuth(): GoogleAuth {
  const [request, , promptAsync] = useIdTokenAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });

  const signIn = useCallback(async () => {
    if (!request) throw new Error('Google sign-in is still loading');
    const result = await promptAsync();
    if (result.type === 'cancel' || result.type === 'dismiss') return null;
    if (result.type !== 'success') {
      const message = 'error' in result ? result.error?.message : null;
      throw new Error(message ?? 'Google sign-in failed');
    }
    const idToken = result.params.id_token ?? result.authentication?.idToken ?? null;
    if (!idToken) throw new Error('Google did not return an ID token');
    return idToken;
  }, [promptAsync, request]);

  const signOut = useCallback(async () => {}, []);

  return useMemo(() => ({ signIn, signOut }), [signIn, signOut]);
}
