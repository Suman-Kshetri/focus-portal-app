import { CircleCheck, FileText, MessagesSquare } from 'lucide-react-native';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { QuestionList, Section } from '@/components/dashboard/DashboardParts';
import { useDashboard } from '@/hooks/useDashboard';
import { useUnreadCount } from '@/hooks/useNotifications';

export function UserDashboard({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const { data, loading, refreshing, error, refresh, retry } = useDashboard();
  const { count: unreadCount } = useUnreadCount();

  return (
    <DashboardLayout
      name={name}
      avatarUrl={avatarUrl}
      stats={[
        {
          label: 'Questions asked',
          icon: MessagesSquare,
          color: '#ffb86a',
          value: data?.myAsked ?? 0,
        },
        { label: 'Solved', icon: CircleCheck, color: '#ff6900', value: data?.mySolved ?? 0 },
        { label: 'Files uploaded', icon: FileText, color: '#f54900', value: data?.filesCount ?? 0 },
        { label: 'Unread', icon: MessagesSquare, color: '#ca3500', value: unreadCount },
      ]}
      footnote="Questions asked, solved and file count are for your account."
      hasData={!!data}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
    >
      <Section title="Followed users · last 24 hours">
        <QuestionList
          questions={data?.followedTodayQuestions ?? []}
          emptyText="No questions from people you follow in the last 24 hours."
        />
      </Section>
    </DashboardLayout>
  );
}
