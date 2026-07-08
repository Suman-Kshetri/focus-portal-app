import { Pressable, Text } from 'react-native';
import { glow } from '../lib/theme';

type Props = { title: string; onPress: () => void; disabled?: boolean };

export default function PrimaryButton({ title, onPress, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={glow}
      className={`h-[54px] items-center justify-center rounded-full bg-brand active:opacity-80 ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className="font-mulish-bold text-base tracking-wide text-white">{title}</Text>
    </Pressable>
  );
}
