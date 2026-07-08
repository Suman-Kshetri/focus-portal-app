import { Moon, Sun } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

export function ThemeToggle() {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      onPress={toggleColorScheme}
      accessibilityLabel="Toggle theme"
    >
      <Icon as={colorScheme === 'dark' ? Sun : Moon} className="size-5" />
    </Button>
  );
}
