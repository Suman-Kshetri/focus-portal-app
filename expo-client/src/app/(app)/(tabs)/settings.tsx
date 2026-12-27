import * as Updates from 'expo-updates';
import { Contrast, Download, LogOut } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Row } from '@/components/profile/Row';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Text } from '@/components/ui/text';
import { fetchJsUpdate, findNewApk, installedVersion } from '@/lib/appUpdate';
import { useAuth } from '@/providers/AuthProvider';

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const { colorScheme, setColorScheme } = useColorScheme();
  const [dark, setDark] = useState(colorScheme === 'dark');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [checking, setChecking] = useState(false);

  const checkForUpdate = async () => {
    if (checking) return;
    setChecking(true);
    try {
      // A new APK comes first: it includes any JavaScript changes too.
      const apk = await findNewApk();
      if (apk) {
        Alert.alert('New version available', `${apk.version} is ready to download.`, [
          { text: 'Later', style: 'cancel' },
          { text: 'Download', onPress: () => void Linking.openURL(apk.url) },
        ]);
      } else if (await fetchJsUpdate()) {
        Alert.alert('Update downloaded', 'Restart the app to apply it.', [
          { text: 'Later', style: 'cancel' },
          { text: 'Restart', onPress: () => void Updates.reloadAsync() },
        ]);
      } else {
        Alert.alert('Up to date', 'You have the latest version.');
      }
    } catch (e) {
      Alert.alert('Could not check', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    setDark(colorScheme === 'dark');
  }, [colorScheme]);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    setColorScheme(next ? 'dark' : 'light');
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="gap-3 p-4">
        <Text className="text-3xl font-bold">Settings</Text>

        <Row
          icon={Contrast}
          label="Dark mode"
          onPress={toggleDark}
          right={
            <View pointerEvents="none">
              <Switch
                value={dark}
                trackColor={{ false: '#a8a29e', true: '#ff6900' }}
                thumbColor="#ffffff"
              />
            </View>
          }
        />

        {Platform.OS === 'android' && (
          <Row
            icon={Download}
            label={checking ? 'Checking…' : 'Check for updates'}
            onPress={() => void checkForUpdate()}
            right={<Text className="text-muted-foreground">{installedVersion}</Text>}
          />
        )}

        <Row icon={LogOut} label="Sign out" onPress={() => setConfirmOpen(true)} />
      </View>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll need to sign in again to use your account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Text>Cancel</Text>
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive"
              onPress={() => {
                void signOut().catch((error) => {
                  Alert.alert(
                    'Sign out',
                    error instanceof Error
                      ? error.message
                      : 'Could not clear saved session tokens.',
                  );
                });
              }}
            >
              <Text className="text-white">Sign out</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SafeAreaView>
  );
}
