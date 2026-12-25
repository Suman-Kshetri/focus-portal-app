import { type Href, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { Icon } from '@/components/ui/icon';

export function BackButton({ fallback = '/welcome' }: { fallback?: Href }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      className="h-11 w-11 items-center justify-center active:opacity-60"
    >
      <Icon as={ArrowLeft} className="size-6 text-foreground" />
    </Pressable>
  );
}
