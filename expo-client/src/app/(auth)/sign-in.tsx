import { Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AntDesign, Ionicons } from '@expo/vector-icons';
import AuthButton from '@/components/AuthButton';
import AuthScreen from '@/components/AuthScreen';
import { useGoogleSignIn } from '@/hooks/useGoogleSignIn';

export default function SignInScreen() {
  const { signIn, loading, error } = useGoogleSignIn();
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/welcome'));

  return (
    <AuthScreen
      title="Welcome to Focus Portal"
      subtitle="Sign in with your Google account to continue."
      header={
        <Pressable
          onPress={goBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="ml-4 mt-2 h-11 w-11 items-center justify-center rounded-full bg-white/10 active:opacity-60"
        >
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </Pressable>
      }
      logo={
        <>
          <Image
            source={require('../../../assets/images/welcome-image.png')}
            accessibilityLabel="Student studying at a desk with a laptop"
            resizeMode="contain"
            style={{ flex: 1, width: '100%', marginBottom: 16 }}
          />
          <View className="mb-6 h-20 w-20 items-center justify-center rounded-2xl bg-white">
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
          className="mt-6 flex-row items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3"
        >
          <Ionicons name="alert-circle" size={18} color="#f87171" />
          <Text className="flex-1 text-sm text-red-300">{error}</Text>
        </View>
      ) : null}
      <AuthButton
        title="Continue with Google"
        onPress={signIn}
        loading={loading}
        icon={<AntDesign name="google" size={20} color="#09090b" />}
      />
    </AuthScreen>
  );
}
