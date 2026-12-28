import * as Updates from 'expo-updates';
import { Contrast, Download, LogOut } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useState } from 'react';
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
import {
  type ApkFile,
  fetchJsUpdate,
  findNewApk,
  installApk,
  installedVersion,
} from '@/lib/appUpdate';
import { useAuth } from '@/providers/AuthProvider';

const showError = (title: string, error: unknown, fallback = 'Please try again.') =>
  Alert.alert(title, error instanceof Error ? error.message : fallback);

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Label shown while checking or downloading; null when idle
  const [status, setStatus] = useState<string | null>(null);

  const install = async (version: string, file: ApkFile) => {
    setStatus('Downloading 0%');
    try {
      await installApk(version, file, (percent) => setStatus(`Downloading ${percent}%`));
    } catch (e) {
      showError('Could not install', e);
    } finally {
      setStatus(null);
    }
  };

  const checkForUpdate = async () => {
    if (status) return;
    setStatus('Checking…');
    try {
      // A new APK comes first: it includes any JavaScript changes too.
      const apk = await findNewApk();
      if (apk) {
        const { version, page, file } = apk;
        Alert.alert('New version available', `${version} is ready to download.`, [
          { text: 'Later', style: 'cancel' },
          { text: 'Open website', onPress: () => void Linking.openURL(page) },
          ...(file ? [{ text: 'Install', onPress: () => void install(version, file) }] : []),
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
      showError('Could not check', e);
    } finally {
      setStatus(null);
    }
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="gap-3 p-4">
        <Text className="text-3xl font-bold">Settings</Text>

        <Row
          icon={Contrast}
          label="Dark mode"
          onPress={toggleColorScheme}
          right={
            <View pointerEvents="none">
              <Switch
                value={colorScheme === 'dark'}
                trackColor={{ false: '#a8a29e', true: '#ff6900' }}
                thumbColor="#ffffff"
              />
            </View>
          }
        />

        {Platform.OS === 'android' && (
          <Row
            icon={Download}
            label={status ?? 'Check for updates'}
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
              onPress={() =>
                void signOut().catch((e) =>
                  showError('Sign out', e, 'Could not clear saved session tokens.'),
                )
              }
            >
              <Text className="text-white">Sign out</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SafeAreaView>
  );
}
