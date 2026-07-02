import { Image, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import BackButton from '../../components/BackButton';
import GoogleButton from '../../components/GoogleButton';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn';

export default function SignInScreen() {
  const { signIn, loading, error } = useGoogleSignIn();

  return (
    <Screen className="flex-1 px-6">
      <View className="pt-3">
        <BackButton />
      </View>

      <View className="flex-1 items-center justify-center gap-3">
        <Image source={require('../../../assets/images/focus-portal-logo.png')} className="mb-3 h-[120px] w-[120px]" resizeMode="contain" />
        <Text className="text-center font-gothic-bold text-[28px] tracking-wide text-ink dark:text-white">Welcome to Focus Portal</Text>
        <Text className="max-w-[300px] text-center font-gothic text-[15px] leading-[22px] text-neutral-500 dark:text-neutral-400">
          Sign in with Google to pick up right where you left off.
        </Text>
      </View>

      <View className="gap-3.5 pb-6">
        {error && <Text className="text-center font-gothic text-[13px] text-red-500 dark:text-red-400">{error}</Text>}
        <GoogleButton onPress={signIn} loading={loading} />
      </View>
    </Screen>
  );
}
