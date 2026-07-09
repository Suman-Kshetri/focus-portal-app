import { Link, type Href } from 'expo-router';
import {
  Bell,
  CircleCheck,
  CircleHelp,
  MessagesSquare,
  SquarePen,
  User,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { QuestionSummary } from '@/hooks/useDashboard';
import { useThemeColors } from '@/lib/theme';

const ICONS = {
  bell: Bell,
  'help-circle': CircleHelp,
  'check-circle': CircleCheck,
  chatbubbles: MessagesSquare,
  'square-pen': SquarePen,
  user: User,
} as const;

export type IconName = keyof typeof ICONS;

export function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: IconName;
  color: string;
}) {
  const Cmp = ICONS[icon];
  return (
    <View className="min-w-[45%] flex-1 gap-3 border border-border bg-card p-4">
      <View
        className="size-10 items-center justify-center"
        style={{ backgroundColor: `${color}26` }}
      >
        <Cmp size={20} color={color} />
      </View>
      <View>
        <Text className="text-2xl font-bold">{value}</Text>
        <Text variant="muted">{label}</Text>
      </View>
    </View>
  );
}

export function QuickAction({
  label,
  icon,
  color,
  href,
}: {
  label: string;
  icon: IconName;
  color: string;
  href: Href;
}) {
  const Cmp = ICONS[icon];
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        className="flex-1 items-center gap-2 border border-border bg-card py-4 active:bg-accent"
      >
        <Cmp size={22} color={color} />
        <Text variant="small">{label}</Text>
      </Pressable>
    </Link>
  );
}

export function RecentQuestionRow({ question }: { question: QuestionSummary }) {
  const colors = useThemeColors();
  const solved = !!question.acceptedAnswer;
  return (
    <View className="gap-1 py-3">
      <Text numberOfLines={2} className="font-medium">
        {question.title}
      </Text>
      <View className="flex-row items-center gap-3">
        <Text variant="muted" className="text-xs">
          {question.answersCount ?? 0} answers · {question.votesScore ?? 0} votes
        </Text>
        {solved && (
          <View className="flex-row items-center gap-1">
            <CircleCheck size={12} color={colors.primary} />
            <Text className="text-xs font-medium">Solved</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export function EmptyQuestions() {
  const colors = useThemeColors();
  return (
    <View className="items-center gap-2 py-8">
      <MessagesSquare size={28} color={colors.mutedForeground} />
      <Text variant="muted">No questions yet</Text>
    </View>
  );
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="gap-3 border border-destructive p-4">
      <Text className="font-medium text-destructive">Couldn't load your dashboard</Text>
      <Text variant="muted">{message}</Text>
      <Button variant="outline" onPress={onRetry}>
        <Text>Retry</Text>
      </Button>
    </View>
  );
}

export function StaleBanner({ message }: { message: string }) {
  return (
    <View className="border border-border bg-muted px-4 py-3">
      <Text variant="small">Showing saved data. {message}</Text>
    </View>
  );
}

export function DashboardSkeleton() {
  return (
    <View className="gap-6">
      <View className="flex-row flex-wrap gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 min-w-[45%] flex-1" />
        ))}
      </View>
      <View className="flex-row gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-20 flex-1" />
        ))}
      </View>
      <Skeleton className="h-48 w-full" />
    </View>
  );
}
