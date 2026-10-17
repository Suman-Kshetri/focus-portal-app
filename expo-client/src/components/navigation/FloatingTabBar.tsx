import { router, Tabs, type Href } from 'expo-router';
import { SquarePen, type LucideIcon } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/lib/theme';

export type TabItem = { name: string; title: string; icon: LucideIcon };

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ASK_ROUTE = '/questions' as Href;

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
              className={`h-12 flex-row items-center justify-center gap-2 rounded-lg ${
                focused ? 'bg-muted px-4' : 'w-12'
              }`}
            >
              <Icon
                size={22}
                color={focused ? colors.primary : colors.mutedForeground}
                strokeWidth={focused ? 2.5 : 1.75}
              />
              {focused && <Text className="text-sm font-medium">{item.title}</Text>}
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ask a question"
        onPress={() => router.push(ASK_ROUTE)}
        className="size-14 items-center justify-center rounded-lg active:opacity-80"
        style={{ backgroundColor: '#ff6900' }} // --chart-2
      >
        <SquarePen size={24} color="#0c0a09" />
      </Pressable>
    </View>
  );
}
