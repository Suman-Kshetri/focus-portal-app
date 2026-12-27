import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

async function askForNotifications() {
  // Android 13+ only shows the prompt once a channel exists
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'General',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (!current.granted && current.canAskAgain) {
    await Notifications.requestPermissionsAsync();
  }
}

/** Asks for notification permission once the user is signed in. */
export function useNotificationPermission(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    askForNotifications().catch((e) => {
      if (__DEV__) console.warn('Notification permission failed', e);
    });
  }, [enabled]);
}
