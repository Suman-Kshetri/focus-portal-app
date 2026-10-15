import { Pressable, Text } from 'react-native';

type Props = { title: string; onPress: () => void; disabled?: boolean };

export default function PrimaryButton({ title, onPress, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      className={`h-[54px] items-center justify-center rounded-lg bg-primary active:opacity-80 ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className="font-mulish-bold text-base tracking-wide text-primary-foreground">
        {title}
      </Text>
    </Pressable>
  );
}
