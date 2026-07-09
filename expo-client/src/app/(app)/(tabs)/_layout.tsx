import { Tabs } from 'expo-router';
import { Folder, LayoutGrid, MessagesSquare, User, type LucideIcon } from 'lucide-react-native';
import { useThemeColors } from '@/lib/theme';

// One source of truth for the tab bar; add a tab by adding a row.
const TABS: { name: string; title: string; icon: LucideIcon }[] = [
  { name: 'dashboard', title: 'Dashboard', icon: LayoutGrid },
  { name: 'files', title: 'Files', icon: Folder },
  { name: 'questions', title: 'Q&A', icon: MessagesSquare },
  { name: 'profile', title: 'Profile', icon: User },
];

export default function TabsLayout() {
  const colors = useThemeColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
      }}
    >
      {TABS.map(({ name, title, icon: TabIcon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size, focused }) => (
              <TabIcon color={color} size={size} strokeWidth={focused ? 2.5 : 1.75} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
