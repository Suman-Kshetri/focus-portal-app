import { ComponentProps } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from 'nativewind';

type IconName = ComponentProps<typeof Ionicons>['name'];

// One source of truth for the tab bar; add a tab by adding a row.
const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'dashboard', title: 'Dashboard', icon: 'grid-outline', iconActive: 'grid' },
  { name: 'files', title: 'Files', icon: 'folder-outline', iconActive: 'folder' },
  { name: 'questions', title: 'Q&A', icon: 'chatbubbles-outline', iconActive: 'chatbubbles' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', iconActive: 'person' },
];

const ACCENT = '#6366f1';

export default function TabsLayout() {
  // Follows the NativeWind theme, so it stays in sync with your ThemeToggle.
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === 'dark';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: dark ? '#94a3b8' : '#64748b',
        tabBarStyle: {
          backgroundColor: dark ? '#0f172a' : '#ffffff',
          borderTopColor: dark ? '#1e293b' : '#e2e8f0',
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons name={focused ? tab.iconActive : tab.icon} colork={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
