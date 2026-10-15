import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { useThemeColors } from '@/lib/theme';

type Props = { title: string; onPress: () => void; loading?: boolean; icon?: ReactNode };

export default function AuthButton({ title, onPress, loading = false, icon }: Props) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: loading, busy: loading }}
      className="mt-10 h-14 flex-row items-center justify-center gap-3 rounded-lg bg-primary active:opacity-80 disabled:opacity-60"
    >
      {loading ? (
        <ActivityIndicator color={colors.background} />
      ) : (
        <>
          {icon}
          <Text className="text-base font-semibold text-primary-foreground">{title}</Text>
        </>
      )}
    </Pressable>
  );
}
