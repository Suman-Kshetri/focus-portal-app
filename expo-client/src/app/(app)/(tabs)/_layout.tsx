import { Tabs } from 'expo-router';
import { Folder, LayoutGrid, MessagesSquare, User } from 'lucide-react-native';
import { FloatingTabBar, type TabItem } from '@/components/navigation/FloatingTabBar';

// One source of truth for the tab bar; add a tab by adding a row.
const TABS: TabItem[] = [
  { name: 'dashboard', title: 'Home', icon: LayoutGrid },
  { name: 'files', title: 'Files', icon: Folder },
  { name: 'questions', title: 'Q&A', icon: MessagesSquare },
  { name: 'profile', title: 'Profile', icon: User },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FloatingTabBar {...props} items={TABS} />}
    >
      {TABS.map(({ name, title }) => (
        <Tabs.Screen key={name} name={name} options={{ title }} />
      ))}
    </Tabs>
  );
}
