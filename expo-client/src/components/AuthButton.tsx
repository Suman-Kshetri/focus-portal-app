import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';

type Props = { title: string; onPress: () => void; loading?: boolean; icon?: ReactNode };

export default function AuthButton({ title, onPress, loading = false, icon }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: loading, busy: loading }}
      className="mt-10 h-14 flex-row items-center justify-center gap-3 rounded-xl bg-white active:opacity-80 disabled:opacity-60"
    >
      {loading ? (
        <ActivityIndicator color="#09090b" />
      ) : (
        <>
          {icon}
          <Text className="text-base font-semibold text-zinc-950">{title}</Text>
        </>
      )}
    </Pressable>
  );
}
