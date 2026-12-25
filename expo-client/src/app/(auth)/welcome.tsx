import { Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import AuthButton from '@/components/AuthButton';
import AuthScreen from '@/components/AuthScreen';

export default function WelcomeScreen() {
  const router = useRouter();
  const goSignIn = () => router.push('/sign-in');

  return (
    <AuthScreen
      title="Your Journey to Answers Starts Here!"
      subtitle="Ask questions, share answers and learn together. Focus Portal helps you get unstuck and stay in the flow."
    >
      <AuthButton title="Get Started" onPress={goSignIn} />
      <Pressable
        onPress={goSignIn}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Already have an account? Login"
        className="mt-5 items-center"
      >
        <Text className="text-sm text-muted-foreground">
          Already have an account? <Text className="font-bold text-foreground">Login</Text>
        </Text>
      </Pressable>
    </AuthScreen>
  );
}
