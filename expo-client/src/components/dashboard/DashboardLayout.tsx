import { CloudOff, TriangleAlert } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  DashboardSkeleton,
  QuickActions,
  Section,
  StatGrid,
  type Action,
  type Stat,
} from '@/components/dashboard/DashboardParts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

type Props = {
  name: string;
  stats: Stat[];
  actions: Action[];
  footnote?: string;
  hasData: boolean;
  loading: boolean;
  refreshing: boolean;
  error?: string | null;
  onRefresh: () => void;
  onRetry: () => void;
  children: ReactNode;
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardLayout({
  name,
  stats,
  actions,
  footnote,
  hasData,
  loading,
  refreshing,
  error,
  onRefresh,
  onRetry,
  children,
}: Props) {
  const renderBody = () => {
    if (!hasData && loading) {
      return <DashboardSkeleton stats={stats.length} actions={actions.length} />;
    }

    if (!hasData && error) {
      return (
        <View className="gap-3">
          <Alert icon={TriangleAlert} variant="destructive">
            <AlertTitle>Couldn't load your dashboard</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button variant="outline" onPress={onRetry}>
            <Text>Retry</Text>
          </Button>
        </View>
      );
    }

    return (
      <>
        {!!error && (
          <Alert icon={CloudOff}>
            <AlertTitle>Showing saved data</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <View className="gap-2">
          <StatGrid stats={stats} />
          {!!footnote && (
            <Text variant="muted" className="text-xs">
              {footnote}
            </Text>
          )}
        </View>

        {actions.length > 0 && (
          <Section title="Quick actions">
            <QuickActions actions={actions} />
          </Section>
        )}

        {children}
      </>
    );
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-6 px-4 pb-8 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View>
          <Text variant="muted">{greeting()},</Text>
          <Text className="text-2xl font-bold">{name} 👋</Text>
        </View>
        {renderBody()}
      </ScrollView>
    </SafeAreaView>
  );
}
