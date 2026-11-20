import { CloudOff, TriangleAlert, User } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Image, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  DashboardSkeleton,
  Section,
  StatGrid,
  type Stat,
} from '@/components/dashboard/DashboardParts';
import { NotificationBell } from '@/components/dashboard/NotificationBell';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useUnreadCount } from '@/hooks/useNotifications';
import { useThemeColors } from '@/lib/theme';

type Props = {
  name: string;
  avatarUrl?: string;
  stats: Stat[];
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

function Header({ name, avatarUrl }: Pick<Props, 'name' | 'avatarUrl'>) {
  const colors = useThemeColors();

  return (
    <View className="flex-row items-center gap-3">
      <View className="size-12 items-center justify-center overflow-hidden rounded-lg bg-muted">
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} className="size-12" />
        ) : (
          <User size={22} color={colors.mutedForeground} />
        )}
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-lg font-semibold">
          {greeting()}, {name}
        </Text>
        <Text variant="muted">Welcome to FocusPortal</Text>
      </View>
      <NotificationBell />
    </View>
  );
}

export function DashboardLayout({
  name,
  avatarUrl,
  stats,
  footnote,
  hasData,
  loading,
  refreshing,
  error,
  onRefresh,
  onRetry,
  children,
}: Props) {
  const { refreshCount } = useUnreadCount();
  const handleRefresh = () => {
    void refreshCount();
    onRefresh();
  };

  const renderBody = () => {
    if (!hasData && loading) return <DashboardSkeleton stats={stats.length} />;

    if (!hasData && error) {
      return (
        <View className="gap-3">
          <Alert icon={TriangleAlert} variant="destructive">
            <AlertTitle>Could not load your dashboard</AlertTitle>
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

        <Section title="Activity overview">
          <StatGrid stats={stats} />
          {!!footnote && (
            <Text variant="muted" className="px-1 text-xs">
              {footnote}
            </Text>
          )}
        </Section>

        {children}
      </>
    );
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-4 px-4 pb-6 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        <Header name={name} avatarUrl={avatarUrl} />
        {renderBody()}
      </ScrollView>
    </SafeAreaView>
  );
}
