import { Hammer, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type Props = { title?: string; message?: string; icon?: LucideIcon };

export function ComingSoon({
  title = 'Coming soon',
  message = 'This feature is under construction.',
  icon = Hammer,
}: Props) {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-background p-6">
      <View className="size-16 items-center justify-center border border-border bg-muted">
        <Icon as={icon} className="size-7 text-muted-foreground" />
      </View>
      <Text variant="h3">{title}</Text>
      <Text variant="muted" className="text-center">
        {message}
      </Text>
    </View>
  );
}
