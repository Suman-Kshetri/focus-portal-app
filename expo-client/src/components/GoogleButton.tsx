import { ActivityIndicator, Image, Pressable, Text } from 'react-native';

type Props = { onPress: () => void; loading?: boolean };

export default function GoogleButton({ onPress, loading }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      onPress={onPress}
      disabled={loading}
      className={`h-[54px] flex-row items-center justify-center gap-3 rounded-full border border-neutral-300 bg-white active:opacity-80 dark:border-white ${loading ? 'opacity-70' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color="#1f1f1f" />
      ) : (
        <>
          <Image source={require('../../assets/images/google.png')} className="h-5 w-5" resizeMode="contain" />
          <Text className="font-mulish-bold text-base text-[#1f1f1f]">Continue with Google</Text>
        </>
      )}
    </Pressable>
  );
}
