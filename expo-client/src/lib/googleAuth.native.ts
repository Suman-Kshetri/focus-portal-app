import { useMemo } from 'react';
import { Platform } from 'react-native';
import { GoogleOneTapSignIn, isSuccessResponse } from 'react-native-nitro-google-signin';
import type { GoogleAuth } from './googleAuth.types';

let configured = false;

function configureGoogleAuth() {
  if (configured) return;
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!webClientId) throw new Error('Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID');
  if (Platform.OS === 'ios' && !iosClientId) {
    throw new Error('Missing EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID');
  }
  GoogleOneTapSignIn.configure({
    webClientId,
    ...(Platform.OS === 'ios' ? { iosClientId } : {}),
  });
  configured = true;
}

export function useGoogleAuth(): GoogleAuth {
  return useMemo(
    () => ({
      signIn: async () => {
        configureGoogleAuth();
        await GoogleOneTapSignIn.checkPlayServices();
        const response = await GoogleOneTapSignIn.presentExplicitSignIn();
        if (!isSuccessResponse(response)) return null;
        const { idToken } = response.data;
        if (!idToken) throw new Error('Google did not return an ID token');
        return idToken;
      },
      signOut: async () => {
        if (!configured) return;
        await GoogleOneTapSignIn.signOut();
      },
    }),
    [],
  );
}
