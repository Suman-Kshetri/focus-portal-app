import { ActivityIndicator, View } from 'react-native';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { UserDashboard } from '@/components/dashboard/UserDashboard';
import { useMe } from '@/hooks/useMe';

export default function DashboardScreen() {
  const { data: me, loading, error, retry } = useMe();

  if (!me) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-8">
        {loading ? (
          <ActivityIndicator size="large" />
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

  return me.role === 'admin' ? <AdminDashboard name={name} /> : <UserDashboard name={name} />;
}
