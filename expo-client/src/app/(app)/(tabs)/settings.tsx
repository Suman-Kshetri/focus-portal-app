import { type Href, useRouter } from 'expo-router';
import { Contrast, Download, LogOut } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useEffect, useState } from 'react';
import { Alert, Platform, Switch, View } from 'react-native';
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
import { useAppUpdates } from '@/hooks/useAppUpdates';
import { installedVersion } from '@/lib/appUpdate';
import { useAuth } from '@/providers/AuthProvider';

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const router = useRouter();
  const updates = useAppUpdates();
  const pending = updates.data?.length ?? 0;
  const updateStatus = pending
    ? `${pending} update${pending > 1 ? 's' : ''} pending`
    : updates.isFetching
      ? 'Checking…'
      : updates.isError
        ? 'Could not check'
        : 'Up to date';
  const { colorScheme, setColorScheme } = useColorScheme();
  const [dark, setDark] = useState(colorScheme === 'dark');
  const [confirmOpen, setConfirmOpen] = useState(false);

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
            label={pending ? 'Updates available' : 'App updates'}
            subtitle={updateStatus}
            onPress={() => router.push('/updates' as Href)}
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
