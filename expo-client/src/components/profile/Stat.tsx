import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/text';

export function Stat({
  label,
  value,
  onPress,
}: {
  label: string;
  value: number;
  onPress?: () => void;
}) {
  const content = (
    <>
      <Text className="text-xl font-bold">{value}</Text>
      <Text className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Text>
    </>
  );

  if (!onPress) {
    return <View className="flex-1 items-center py-3">{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${label.toLowerCase()}`}
      className="flex-1 items-center py-3 active:opacity-70"
    >
      {content}
    </Pressable>
  );
}
