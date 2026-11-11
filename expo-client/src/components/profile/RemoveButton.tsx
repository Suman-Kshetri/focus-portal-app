import { Trash2 } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { Text } from '@/components/ui/text';

const DANGER = '#ef4444';

export function RemoveButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className="flex-row items-center gap-2 rounded-full bg-card px-4 py-2 active:opacity-70"
    >
      <Trash2 size={14} color={DANGER} />
      <Text className="text-sm font-medium" style={{ color: DANGER }}>
        {label}
      </Text>
    </Pressable>
  );
}
