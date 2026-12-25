import { router, Tabs, type Href } from 'expo-router';
import { Settings, SquarePen, type LucideIcon } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/lib/theme';

export type TabItem = { name: string; title: string; icon: LucideIcon };

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const SETTINGS = '/settings' as Href;
const SETTINGS_ICON = Settings;

export function FloatingTabBar({
  state,
  emitter,
  navigateToTab,
  items,
}: TabBarProps & { items: TabItem[] }) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  return (
    <View
      className="flex-row items-center justify-between gap-3 bg-background px-3 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
    >
      <View className="flex-row items-center gap-1 rounded-lg border border-border bg-card p-1">
        {state.routes.map((route, index) => {
          const item = items.find((t) => t.name === route.name);
          if (!item) return null;

          const focused = state.index === index;
          const Icon = item.icon;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={item.title}
              onPress={onPress}
              className={`size-12 items-center justify-center rounded-lg ${focused ? 'bg-muted' : ''}`}
            >
              <Icon
                size={22}
                color={focused ? colors.primary : colors.mutedForeground}
                strokeWidth={focused ? 2.5 : 1.75}
              />
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="View settings"
        onPress={() => router.push(SETTINGS)}
        className="size-[58px] items-center justify-center rounded-2xl active:opacity-80"
        style={{ backgroundColor: '#ff6900' }}
      >
        <Settings size={26} color="#0c0a09" strokeWidth={2.25} />
      </Pressable>
    </View>
  );
}
