import { CircleCheck, CircleHelp, MessagesSquare, Users } from 'lucide-react-native';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { AdminUserList, Section } from '@/components/dashboard/DashboardParts';
import { useAdminDashboard } from '@/hooks/useAdminDashboard';

const USERS_SHOWN = 8;

export function AdminDashboard({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const { data, loading, refreshing, error, refresh, retry } = useAdminDashboard();
  const users = data?.users ?? [];
  const questions = data?.questions ?? [];

  return (
    <DashboardLayout
      name={name}
      avatarUrl={avatarUrl}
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
          value: questions.filter((q) => !!q.acceptedAnswerId).length,
        },
      ]}
      footnote="Counts cover the latest page of users and questions."
      hasData={!!data}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
    >
      <Section title="Users">
        <AdminUserList users={users.slice(0, USERS_SHOWN)} />
      </Section>
    </DashboardLayout>
  );
}
