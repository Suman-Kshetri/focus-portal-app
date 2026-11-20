import { router, useFocusEffect } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useCallback } from 'react';
import { AppState, Pressable, View } from 'react-native';
import { Text } from '@/components/ui/text';
import { useUnreadCount } from '@/hooks/useNotifications';
import { useThemeColors } from '@/lib/theme';

export function NotificationBell() {
  const colors = useThemeColors();
  const { count, refreshCount } = useUnreadCount();

  // Refresh when the dashboard gains focus and when the app returns to the foreground.
  useFocusEffect(
    useCallback(() => {
      void refreshCount();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void refreshCount();
      });
      return () => subscription.remove();
    }, [refreshCount]),
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Notifications, ${count} unread`}
      onPress={() => router.push('/notifications' as never)}
      className="size-12 items-center justify-center rounded-lg border border-border bg-card active:opacity-80"
    >
      <Bell size={20} color={colors.primary} />
      {count > 0 && (
        <View className="absolute right-1 top-1 min-w-5 items-center rounded-full bg-destructive px-1">
          <Text className="text-[10px] font-bold text-white">{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </Pressable>
  );
}
