import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ENDPOINTS } from '@/api/endpoints';
import { useGoogleAuth } from '@/lib/googleAuth';
import { queryClient } from '@/lib/tanstack-query/queryClient';
import {
  activateSession,
  clearTokens,
  endSession,
  getRefreshToken,
  postJson,
  saveTokens,
  setOnSessionExpired,
  SessionChangedError,
  type Tokens,
} from '@/lib/session';

type Auth = {
  isLoaded: boolean;
  isSignedIn: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setSignedIn] = useState<boolean | null>(null);
  const googleAuth = useGoogleAuth();

  useEffect(() => {
    setOnSessionExpired(() => {
      setSignedIn(false);
      queryClient.clear();
    });
    // A stored refresh token means signed in, so the app also opens offline
    getRefreshToken()
      .then((token) => {
        if (token) activateSession();
        setSignedIn(Boolean(token));
      })
      .catch(() => setSignedIn(false));
  }, []);

  const signIn = useCallback(async () => {
    const idToken = await googleAuth.signIn();
    if (!idToken) return; // user closed the dialog
    const tokens = await postJson<Tokens>(ENDPOINTS.auth.google, { idToken });
    queryClient.clear(); // nothing from an earlier account may survive
    const epoch = activateSession();
    const saved = await saveTokens(tokens, epoch);
    if (!saved) throw new SessionChangedError();
    setSignedIn(true);
  }, [googleAuth]);

  const signOut = useCallback(async () => {
    endSession();

    let refreshToken: string | null = null;
    let readError: unknown = null;
    try {
      refreshToken = await getRefreshToken();
    } catch (error) {
      readError = error;
    }

    let clearError: unknown = null;
    try {
      await clearTokens();
    } catch (error) {
      clearError = error;
    } finally {
      setSignedIn(false);
      queryClient.clear();
    }

    // Local sign-out is complete; revocation and Google cleanup are best-effort.
    await Promise.allSettled([
      refreshToken ? postJson(ENDPOINTS.auth.logout, { refreshToken }) : Promise.resolve(null),
      googleAuth.signOut(),
    ]);

    const error = clearError ?? readError;
    if (error) throw error;
  }, [googleAuth]);

  const value = useMemo(
    () => ({ isLoaded: isSignedIn !== null, isSignedIn: isSignedIn === true, signIn, signOut }),
    [isSignedIn, signIn, signOut],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const auth = use(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}
