import { useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href } from 'expo-router';
import { useUser } from '@clerk/expo';
import { Text } from '@/components/ui/text';
import { DashboardData, useDashboard } from '@/hooks/useDashboard';
import {
  DashboardSkeleton,
  EmptyQuestions,
  ErrorCard,
  IconName,
  QuickAction,
  RecentQuestionRow,
  StaleBanner,
  StatCard,
} from '@/components/DashboardParts';

/* ---------- static config (module scope: never re-created on render) ---------- */

const STAT_CARDS: {
  key: string;
  label: string;
  icon: IconName;
  color: string;
  select: (d: DashboardData) => number;
}[] = [
  { key: 'unread', label: 'Unread', icon: 'bell', color: '#ffb86a', select: (d) => d.unreadCount },
  {
    key: 'questions',
    label: 'Questions',
    icon: 'chatbubbles',
    color: '#ff6900',
    select: (d) => d.totalLoaded,
  },
  {
    key: 'unanswered',
    label: 'Unanswered',
    icon: 'help-circle',
    color: '#f54900',
    select: (d) => d.unanswered,
  },
  {
    key: 'solved',
    label: 'Solved',
    icon: 'check-circle',
    color: '#ca3500',
    select: (d) => d.solved,
  },
];

const QUICK_ACTIONS: { label: string; icon: IconName; color: string; href: Href }[] = [
  { label: 'Ask', icon: 'square-pen', color: '#ff6900', href: '/questions' as Href },
  { label: 'Profile', icon: 'user', color: '#f54900', href: '/profile' as Href },
];

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/* ---------- screen ---------- */

export default function DashboardScreen() {
  const { user } = useUser();
  const { data, loading, refreshing, error, refresh, retry } = useDashboard();

  const name = user?.firstName ?? user?.username ?? 'there';

  const stats = useMemo(
    () => STAT_CARDS.map((c) => ({ ...c, value: data ? c.select(data) : 0 })),
    [data],
  );

  const showSkeleton = loading && !data;
  const showFatalError = !!error && !data;
  const showStaleBanner = !!error && !!data;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-6 px-4 pb-8 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <View>
          <Text variant="muted">{greeting()},</Text>
          <Text className="text-2xl font-bold">{name} 👋</Text>
        </View>

        {showStaleBanner && <StaleBanner message={error ?? ''} />}

        {showSkeleton ? (
          <DashboardSkeleton />
        ) : showFatalError ? (
          <ErrorCard message={error ?? ''} onRetry={retry} />
        ) : (
          <>
            <View className="gap-2">
              <View className="flex-row flex-wrap gap-3">
                {stats.map((s) => (
                  <StatCard
                    key={s.key}
                    label={s.label}
                    value={s.value}
                    icon={s.icon}
                    color={s.color}
                  />
                ))}
              </View>
              <Text variant="muted" className="text-xs">
                Question counts cover the latest page of questions.
              </Text>
            </View>

            <View>
              <Text variant="large" className="mb-3">
                Quick actions
              </Text>
              <View className="flex-row gap-3">
                {QUICK_ACTIONS.map((a) => (
                  <QuickAction
                    key={a.label}
                    label={a.label}
                    icon={a.icon}
                    color={a.color}
                    href={a.href}
                  />
                ))}
              </View>
            </View>

            <View>
              <Text variant="large" className="mb-1">
                Recent questions
              </Text>
              <View className="rounded-lg border border-border bg-card px-4">
                {data?.recentQuestions.length ? (
                  data.recentQuestions.map((q, index) => (
                    <View key={q._id} className={index > 0 ? 'border-t border-border' : ''}>
                      <RecentQuestionRow question={q} />
                    </View>
                  ))
                ) : (
                  <EmptyQuestions />
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
