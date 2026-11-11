import { ActivityIndicator, KeyboardAvoidingView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EditProfileForm } from '@/components/profile/EditProfileForm';
import { Text } from '@/components/ui/text';
import { useMe } from '@/hooks/useMe';
import { useThemeColors } from '@/lib/theme';

export default function EditProfileScreen() {
  const { data: user, error, retry } = useMe();
  const colors = useThemeColors();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        {user ? (
          <EditProfileForm user={user} />
        ) : error ? (
          <Pressable onPress={retry} className="flex-1 items-center justify-center">
            <Text>{error} Tap to retry.</Text>
          </Pressable>
        ) : (
          <ActivityIndicator className="flex-1" color={colors.primary} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
