import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

export function BackButton() {
  const router = useRouter();
  return (
    <Button variant="ghost" size="icon" onPress={() => router.back()} accessibilityLabel="Go back">
      <Icon as={ArrowLeft} className="size-5" />
    </Button>
  );
}
