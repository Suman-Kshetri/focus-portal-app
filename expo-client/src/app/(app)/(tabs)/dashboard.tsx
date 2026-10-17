import { ActivityIndicator, View } from 'react-native';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { UserDashboard } from '@/components/dashboard/UserDashboard';
import { useMe } from '@/hooks/useMe';
import { useThemeColors } from '@/lib/theme';

export default function DashboardScreen() {
  const { data: me, loading, error, retry } = useMe();
  const colors = useThemeColors();

  if (!me) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-8">
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            <Text variant="muted" className="text-center">
              {error}
            </Text>
            <Button variant="outline" onPress={retry}>
              <Text>Retry</Text>
            </Button>
          </>
        )}
      </View>
    );
  }

  const name = me.firstName || me.username;

  const Dashboard = me.role === 'admin' ? AdminDashboard : UserDashboard;

  return <Dashboard name={name} avatarUrl={me.profilePicture} />;
}
