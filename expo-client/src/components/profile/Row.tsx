import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/lib/theme';

type Props = {
  icon: LucideIcon;
  label: string;
  value?: string;
  /** Muted second line under the label. */
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
};

export function Row({ icon: Icon, label, value, subtitle, onPress, right }: Props) {
  const colors = useThemeColors();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-2xl bg-card p-3 active:opacity-80"
    >
      <View className="size-11 items-center justify-center rounded-full bg-background">
        <Icon size={20} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className={value ? 'text-xs text-muted-foreground' : ''}>{label}</Text>
        {!!value && <Text numberOfLines={1}>{value}</Text>}
        {!!subtitle && <Text variant="muted">{subtitle}</Text>}
      </View>
      {right}
    </Pressable>
  );
}
