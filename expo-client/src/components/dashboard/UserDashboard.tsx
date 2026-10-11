import type { Href } from 'expo-router';
import {
  Bell,
  CircleCheck,
  CircleHelp,
  MessagesSquare,
  SquarePen,
  User,
} from 'lucide-react-native';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { QuestionList, Section, type Action } from '@/components/dashboard/DashboardParts';
import { useDashboard } from '@/hooks/useDashboard';

const ACTIONS: Action[] = [
  { label: 'Ask', icon: SquarePen, color: '#ff6900', href: '/questions' as Href },
  { label: 'Profile', icon: User, color: '#f54900', href: '/profile' as Href },
];

export function UserDashboard({ name }: { name: string }) {
  const { data, loading, refreshing, error, refresh, retry } = useDashboard();

  return (
    <DashboardLayout
      name={name}
      stats={[
        { label: 'Unread', icon: Bell, color: '#ffb86a', value: data?.unreadCount ?? 0 },
        {
          label: 'Questions',
          icon: MessagesSquare,
          color: '#ff6900',
          value: data?.totalLoaded ?? 0,
        },
        { label: 'Unanswered', icon: CircleHelp, color: '#f54900', value: data?.unanswered ?? 0 },
        { label: 'Solved', icon: CircleCheck, color: '#ca3500', value: data?.solved ?? 0 },
      ]}
      actions={ACTIONS}
      footnote="Question counts cover the latest page of questions."
      hasData={!!data}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
    >
      <Section title="Recent questions">
        <QuestionList questions={data?.recentQuestions ?? []} />
      </Section>
    </DashboardLayout>
  );
}
