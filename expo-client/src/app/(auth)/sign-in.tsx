import { Image, Text, View } from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { CircleAlert } from 'lucide-react-native';
import { Icon } from '@/components/ui/icon';
import { useThemeColors } from '@/lib/theme';
import AuthButton from '@/components/AuthButton';
import AuthScreen from '@/components/AuthScreen';
import { BackButton } from '@/components/BackButton';
import { useGoogleSignIn } from '@/hooks/useGoogleSignIn';

export default function SignInScreen() {
  const colors = useThemeColors();
  const { signIn, loading, error } = useGoogleSignIn();

  return (
    <AuthScreen
      title="Welcome to Focus Portal"
      subtitle="Sign in with your Google account to continue."
      header={
        <View className="ml-4 mt-2 self-start">
          <BackButton />
        </View>
      }
      logo={
        <>
          <Image
            source={require('../../../assets/images/welcome-image.png')}
            accessibilityLabel="Student studying at a desk with a laptop"
            resizeMode="contain"
            style={{ flex: 1, width: '100%', marginBottom: 16 }}
          />
          <View className="mb-6 h-20 w-20 items-center justify-center rounded-lg bg-white">
            <Image
              source={require('../../../assets/images/icon.png')}
              accessibilityLabel="Focus Portal logo"
              resizeMode="contain"
              style={{ width: 56, height: 56 }}
            />
          </View>
        </>
      }
    >
      {error ? (
        <View
          accessibilityRole="alert"
          className="mt-6 flex-row items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3"
        >
          <Icon as={CircleAlert} className="size-5 text-destructive" />
          <Text className="flex-1 text-sm text-destructive">{error}</Text>
        </View>
      ) : null}
      <AuthButton
        title="Continue with Google"
        onPress={signIn}
        loading={loading}
        icon={<AntDesign name="google" size={20} color={colors.background} />}
      />
    </AuthScreen>
  );
}
