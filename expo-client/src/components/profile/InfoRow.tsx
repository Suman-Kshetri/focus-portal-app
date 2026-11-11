import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';

const ACCENT = '#ff6900';

export function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row items-center gap-3 p-4">
      <View className="size-10 items-center justify-center rounded-xl bg-muted">
        <Icon size={18} color={ACCENT} />
      </View>
      <View className="flex-1">
        <Text className="text-xs text-muted-foreground">{label}</Text>
        <Text className="font-medium" numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}
