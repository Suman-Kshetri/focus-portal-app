import { View } from 'react-native';
import { Text } from '@/components/ui/text';

export function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-1 items-center py-3">
      <Text className="text-xl font-bold">{value}</Text>
      <Text className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Text>
    </View>
  );
}
