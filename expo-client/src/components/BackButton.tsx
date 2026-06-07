import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../theme';

export default function BackButton() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <Pressable
      accessibilityLabel="Go back"
      hitSlop={14}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
      className="self-start"
    >
      <Ionicons name="arrow-back" size={22} color={theme.text} />
    </Pressable>
  );
}
