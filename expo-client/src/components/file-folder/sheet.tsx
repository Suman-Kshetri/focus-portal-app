import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';

export function Sheet({
  visible,
  title,
  centered,
  onClose,
  onDismiss,
  children,
}: {
  visible: boolean;
  title: string;
  /** Shows a dialog in the middle of the screen. Use it for anything with a text input. */
  centered?: boolean;
  onClose: () => void;
  onDismiss?: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={centered ? 'fade' : 'slide'}
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      {/* Padding by the keyboard height keeps the content above the keyboard. */}
      <KeyboardAvoidingView
        behavior="padding"
        className={centered ? 'flex-1 justify-center px-6' : 'flex-1 justify-end'}
      >
        <Pressable className="absolute inset-0 bg-black/50" onPress={onClose} />
        <View
          className={
            centered
              ? 'max-h-[80%] rounded-2xl border border-border bg-popover p-4'
              : 'max-h-[70%] rounded-t-2xl border-t border-border bg-popover px-4 pt-3'
          }
          style={centered ? undefined : { paddingBottom: insets.bottom + 12 }}
        >
          {!centered && (
            <View className="mb-3 h-1 w-10 self-center rounded-full bg-muted-foreground/40" />
          )}
          <Text className="mb-2 text-lg font-bold text-popover-foreground" numberOfLines={1}>
            {title}
          </Text>
          <ScrollView className="grow-0" keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetOption({
  label,
  icon,
  destructive,
  onPress,
}: {
  label: string;
  icon?: LucideIcon;
  destructive?: boolean;
  onPress: () => void;
}) {
  const color = destructive ? 'text-destructive' : 'text-popover-foreground';
  return (
    <Pressable
      className="flex-row items-center gap-3 rounded-lg px-2 py-3 active:bg-accent"
      onPress={onPress}
    >
      {icon && <Icon as={icon} className={`size-5 ${color}`} />}
      <Text className={`text-base ${color}`}>{label}</Text>
    </Pressable>
  );
}
