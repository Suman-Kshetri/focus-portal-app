import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { GoogleOneTapSignIn, isSuccessResponse } from 'react-native-nitro-google-signin';
import { ENDPOINTS } from '@/api/endpoints';
import {
  clearTokens,
  getRefreshToken,
  postJson,
  saveTokens,
  setOnSessionExpired,
  settleRefresh,
  type Tokens,
} from '@/lib/session';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
if (webClientId) GoogleOneTapSignIn.configure({ webClientId });

type Auth = {
  isLoaded: boolean;
  isSignedIn: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    setOnSessionExpired(() => setSignedIn(false));
    // A stored refresh token means signed in, so the app also opens offline
    getRefreshToken()
      .then((token) => setSignedIn(Boolean(token)))
      .catch(() => setSignedIn(false));
  }, []);

  const signIn = useCallback(async () => {
    await GoogleOneTapSignIn.checkPlayServices();
    const response = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (!isSuccessResponse(response)) return; // user closed the dialog

    const { idToken } = response.data;
    if (!idToken) throw new Error('Google did not return an ID token');

    await saveTokens(await postJson<Tokens>(ENDPOINTS.auth.google, { idToken }));
    setSignedIn(true);
  }, []);

  const signOut = useCallback(async () => {
    await settleRefresh(); // so we revoke the newest refresh token
    const refreshToken = await getRefreshToken();
    // Sign out locally even if the server or Google cannot be reached
    await Promise.allSettled([
      refreshToken ? postJson(ENDPOINTS.auth.logout, { refreshToken }) : null,
      GoogleOneTapSignIn.signOut(),
    ]);
    await clearTokens();
    setSignedIn(false);
  }, []);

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
