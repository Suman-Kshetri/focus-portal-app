import { View } from 'react-native';
import { Text } from '@/components/ui/text';

export function ComingSoon({ title = 'Coming soon' }: { title?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-2 bg-background p-6">
      <Text variant="h3">{title}</Text>
      <Text variant="muted">This feature is under construction.</Text>
    </View>
  );
}
