import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AntDesign, Ionicons } from '@expo/vector-icons';
import { useGoogleSignIn } from '@/hooks/useGoogleSignIn';

export default function SignInScreen() {
  const { signIn, loading, error } = useGoogleSignIn();

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <SafeAreaView className="flex-1 bg-[#0B0D12]">
      <Animated.View
        style={{ opacity, transform: [{ translateY }] }}
        className="flex-1 justify-between px-6 pb-6 pt-16"
      >
        {/* Brand / hero */}
        <View className="items-center">
          <View className="h-20 w-20 items-center justify-center rounded-3xl bg-indigo-500/15 border border-indigo-400/30">
            <Ionicons name="timer-outline" size={40} color="#818cf8" />
          </View>

          <Text className="mt-8 text-center text-4xl font-bold tracking-tight text-white">
            Focus Portal
          </Text>
          <Text className="mt-3 max-w-[280px] text-center text-base leading-6 text-zinc-400">
            Plan your day, block out distractions, and get deep work done.
          </Text>
        </View>

        {/* Actions */}
        <View className="gap-4">
          {error ? (
            <View className="flex-row items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3">
              <Ionicons name="alert-circle" size={18} color="#f87171" />
              <Text className="flex-1 text-sm text-red-300">{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={signIn}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
            accessibilityState={{ disabled: loading, busy: loading }}
            className="h-14 flex-row items-center justify-center gap-3 rounded-2xl bg-white active:opacity-80 disabled:opacity-60"
          >
            {loading ? (
              <ActivityIndicator color="#18181b" />
            ) : (
              <>
                <AntDesign name="google" size={20} color="#18181b" />
                <Text className="text-base font-semibold text-zinc-900">Continue with Google</Text>
              </>
            )}
          </Pressable>

          <Text className="px-4 text-center text-xs leading-5 text-zinc-500">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}
