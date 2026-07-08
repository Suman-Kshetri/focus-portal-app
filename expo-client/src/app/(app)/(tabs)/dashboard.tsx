import { useMemo } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href } from 'expo-router';
import { useUser } from '@clerk/clerk-expo';
import { DashboardStats, useDashboard } from '../../../hooks/useDashboard';
import {
  DashboardSkeleton,
  EmptyFiles,
  ErrorCard,
  IconName,
  QuickAction,
  RecentFileRow,
  StaleBanner,
  StatCard,
} from '../../../components/DashboardParts';

/* ---------- static config (module scope: never re-created on render) ---------- */

const STAT_CARDS: {
  key: string;
  label: string;
  icon: IconName;
  color: string;
  select: (d: DashboardStats) => number;
}[] = [
  {
    key: 'files',
    label: 'Files',
    icon: 'documents',
    color: '#6366f1',
    select: (d) => d.totalFiles,
  },
  {
    key: 'folders',
    label: 'Folders',
    icon: 'folder',
    color: '#f59e0b',
    select: (d) => d.totalFolders,
  },
  {
    key: 'pdf',
    label: 'PDFs',
    icon: 'document-text',
    color: '#ef4444',
    select: (d) => d.byType.pdf ?? 0,
  },
  {
    key: 'image',
    label: 'Images',
    icon: 'image',
    color: '#22c55e',
    select: (d) => d.byType.image ?? 0,
  },
];

const QUICK_ACTIONS: { label: string; icon: IconName; color: string; href: Href }[] = [
  { label: 'Upload', icon: 'cloud-upload', color: '#6366f1', href: '/files' as Href },
  { label: 'Folders', icon: 'folder-open', color: '#f59e0b', href: '/files' as Href },
  { label: 'Ask', icon: 'chatbubbles', color: '#22c55e', href: '/questions' as Href },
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
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50 dark:bg-slate-950">
      <ScrollView
        contentContainerClassName="gap-6 px-4 pb-8 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        {/* Header */}
        <View>
          <Text className="text-sm text-slate-500 dark:text-slate-400">{greeting()},</Text>
          <Text className="text-2xl font-bold text-slate-900 dark:text-white">{name} 👋</Text>
        </View>

        {showStaleBanner && <StaleBanner message={error ?? ''} />}

        {showSkeleton ? (
          <DashboardSkeleton />
        ) : showFatalError ? (
          <ErrorCard message={error ?? ''} onRetry={retry} />
        ) : (
          <>
            {/* Stats */}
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

            {/* Quick actions */}
            <View>
              <Text className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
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

            {/* Recent files */}
            <View>
              <Text className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
                Recent files
              </Text>
              <View className="rounded-2xl border border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
                {data?.recentFiles?.length ? (
                  data.recentFiles.map((file, index) => (
                    <View
                      key={file._id}
                      className={index > 0 ? 'border-t border-slate-100 dark:border-slate-800' : ''}
                    >
                      <RecentFileRow file={file} />
                    </View>
                  ))
                ) : (
                  <EmptyFiles />
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
