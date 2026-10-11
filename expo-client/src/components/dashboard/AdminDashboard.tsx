import type { Href } from 'expo-router';
import { CircleCheck, CircleHelp, MessagesSquare, User, Users } from 'lucide-react-native';
import { View } from 'react-native';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Section, type Action } from '@/components/dashboard/DashboardParts';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useAdminDashboard, type AdminUser } from '@/hooks/useAdminDashboard';

const ACTIONS: Action[] = [
  { label: 'Q&A', icon: MessagesSquare, color: '#ff6900', href: '/questions' as Href },
  { label: 'Profile', icon: User, color: '#f54900', href: '/profile' as Href },
];

const USERS_SHOWN = 5;

function UserList({ users }: { users: AdminUser[] }) {
  return (
    <Card className="py-0">
      <CardContent className="px-4">
        {users.length === 0 ? (
          <Text variant="muted" className="py-8 text-center">
            No users yet
          </Text>
        ) : (
          users.map((u, index) => (
            <View key={u._id} className={index > 0 ? 'border-t border-border py-3' : 'py-3'}>
              <Text className="font-medium">{u.username ?? u.email ?? u._id}</Text>
              {!!u.email && (
                <Text variant="muted" className="text-xs">
                  {u.email}
                </Text>
              )}
            </View>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function AdminDashboard({ name }: { name: string }) {
  const { data, loading, refreshing, error, refresh, retry } = useAdminDashboard();
  const users = data?.users ?? [];
  const questions = data?.questions ?? [];

  return (
    <DashboardLayout
      name={name}
      stats={[
        { label: 'Users', icon: Users, color: '#ffb86a', value: users.length },
        { label: 'Questions', icon: MessagesSquare, color: '#ff6900', value: questions.length },
        {
          label: 'Unanswered',
          icon: CircleHelp,
          color: '#f54900',
          value: questions.filter((q) => (q.answersCount ?? 0) === 0).length,
        },
        {
          label: 'Solved',
          icon: CircleCheck,
          color: '#ca3500',
          value: questions.filter((q) => !!q.acceptedAnswer).length,
        },
      ]}
      actions={ACTIONS}
      footnote="Counts cover the latest page of users and questions."
      hasData={!!data}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
    >
      <Section title="Users">
        <UserList users={users.slice(0, USERS_SHOWN)} />
      </Section>
    </DashboardLayout>
  );
}
