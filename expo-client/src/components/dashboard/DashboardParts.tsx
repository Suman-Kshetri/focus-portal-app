import { Link, type Href } from 'expo-router';
import { CircleCheck, MessagesSquare, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { QuestionSummary } from '@/hooks/useDashboard';
import { useThemeColors } from '@/lib/theme';

export type Stat = { label: string; value: number; icon: LucideIcon; color: string };
export type Action = { label: string; icon: LucideIcon; color: string; href: Href };

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text variant="large">{title}</Text>
      {children}
    </View>
  );
}

function StatCard({ label, value, icon: Icon, color }: Stat) {
  return (
    <Card className="min-w-[45%] flex-1 py-4">
      <CardContent className="gap-3 px-4">
        <View
          className="size-10 items-center justify-center"
          style={{ backgroundColor: `${color}26` }}
        >
          <Icon size={20} color={color} />
        </View>
        <View>
          <Text className="text-2xl font-bold">{value}</Text>
          <Text variant="muted">{label}</Text>
        </View>
      </CardContent>
    </Card>
  );
}

export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {stats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
      ))}
    </View>
  );
}

export function QuickActions({ actions }: { actions: Action[] }) {
  return (
    <View className="flex-row gap-3">
      {actions.map(({ label, icon: Icon, color, href }) => (
        <Link key={label} href={href} asChild>
          <Button variant="outline" className="h-20 flex-1 flex-col gap-2 sm:h-20">
            <Icon size={22} color={color} />
            <Text>{label}</Text>
          </Button>
        </Link>
      ))}
    </View>
  );
}

function QuestionRow({ question }: { question: QuestionSummary }) {
  const colors = useThemeColors();

  return (
    <View className="gap-1 py-3">
      <Text numberOfLines={2} className="font-medium">
        {question.title}
      </Text>
      <View className="flex-row items-center gap-3">
        <Text variant="muted" className="text-xs">
          {question.answersCount ?? 0} answers · {question.votesScore ?? 0} votes
        </Text>
        {!!question.acceptedAnswer && (
          <Badge variant="outline" className="rounded-none">
            <CircleCheck size={12} color={colors.primary} />
            <Text>Solved</Text>
          </Badge>
        )}
      </View>
    </View>
  );
}

export function QuestionList({ questions }: { questions: QuestionSummary[] }) {
  const colors = useThemeColors();

  return (
    <Card className="py-0">
      <CardContent className="px-4">
        {questions.length === 0 ? (
          <View className="items-center gap-2 py-8">
            <MessagesSquare size={28} color={colors.mutedForeground} />
            <Text variant="muted">No questions yet</Text>
          </View>
        ) : (
          questions.map((q, index) => (
            <View key={q._id} className={index > 0 ? 'border-t border-border' : ''}>
              <QuestionRow question={q} />
            </View>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardSkeleton({ stats, actions }: { stats: number; actions: number }) {
  return (
    <View className="gap-6">
      <View className="flex-row flex-wrap gap-3">
        {Array.from({ length: stats }, (_, i) => (
          <Skeleton key={i} className="h-28 min-w-[45%] flex-1" />
        ))}
      </View>
      <View className="flex-row gap-3">
        {Array.from({ length: actions }, (_, i) => (
          <Skeleton key={i} className="h-20 flex-1" />
        ))}
      </View>
      <Skeleton className="h-48 w-full" />
    </View>
  );
}
