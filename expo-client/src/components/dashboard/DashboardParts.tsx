import { Link, type Href } from 'expo-router';
import { CircleCheck, MessagesSquare, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { QuestionSummary } from '@/hooks/useDashboard';
import { useThemeColors } from '@/lib/theme';

export type Stat = { label: string; value: number; icon: LucideIcon; color: string };
export type Action = { label: string; icon: LucideIcon; color: string; href: Href };

// These mirror --chart-2 and --chart-4 in global.css (same in light and dark).
const ACCENT = '#ff6900';
const DEEP_SHADES = new Set(['#ca3500', '#9f2d00']); // need light text

/** Titled panel that wraps each dashboard block. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="gap-3 rounded-lg p-3">
      <Text variant="large" className="px-1">
        {title}
      </Text>
      {children}
    </Card>
  );
}

function FolderCard({ label, value, icon: Icon, color }: Stat) {
  const ink = DEEP_SHADES.has(color) ? '#fafaf9' : '#0c0a09';
  const fill = { backgroundColor: color };

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      className="h-36 min-w-[45%] flex-1 overflow-hidden rounded-lg"
      style={fill}
    >
      {/* back of the folder, paper, tab, then front */}
      <View className="absolute inset-0 bg-black/20" />
      <View className="absolute left-2 right-2 top-3 h-14 rounded-lg bg-white/60" />
      <View className="absolute left-0 top-7 h-8 w-1/2 rounded-t-lg" style={fill} />
      <View className="absolute bottom-0 left-0 right-0 top-12" style={fill} />

      <View className="absolute left-3 top-10 size-8 items-center justify-center rounded-lg bg-white">
        <Icon size={18} color={color} />
      </View>
      <View className="absolute bottom-3 left-3">
        <Text className="text-xs" style={{ color: ink }}>
          {label}
        </Text>
        <Text className="text-2xl font-bold" style={{ color: ink }}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {stats.map((stat) => (
        <FolderCard key={stat.label} {...stat} />
      ))}
    </View>
  );
}

export function CallToAction({ action }: { action: Action }) {
  const { label, icon: Icon, href } = action;

  return (
    <View className="items-center gap-2 rounded-lg bg-muted px-4 py-6">
      <Text variant="large">Community Q&A</Text>
      <Text variant="muted" className="text-center">
        Ask, answer and help others.
      </Text>
      <Link href={href} asChild>
        <Pressable
          accessibilityRole="button"
          className="mt-2 h-11 min-w-40 flex-row items-center justify-center gap-2 rounded-lg px-6 active:opacity-80"
          style={{ backgroundColor: ACCENT }}
        >
          <Icon size={18} color="#0c0a09" />
          <Text className="font-semibold" style={{ color: '#0c0a09' }}>
            {label}
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}

function QuestionRow({ question }: { question: QuestionSummary }) {
  const colors = useThemeColors();
  if (!question) return null;
  const solved = !!question.acceptedAnswerId;
  const Icon = solved ? CircleCheck : MessagesSquare;

  return (
    <View className="gap-2 rounded-lg border border-border bg-muted p-3">
      <View className="flex-row items-center gap-3">
        <View
          className="size-12 items-center justify-center rounded-lg"
          style={{ backgroundColor: ACCENT }}
        >
          <Icon size={22} color="#0c0a09" />
        </View>
        <View className="flex-1 gap-1">
          <Text numberOfLines={2} className="font-medium">
            {question.title ?? 'Untitled question'}
          </Text>
          <Text variant="muted" className="text-xs">
            {solved ? 'Solved' : 'Open'}
            {question.tags?.length ? ` · ${question.tags.slice(0, 2).join(', ')}` : ''}
          </Text>
        </View>
      </View>
      <View className="flex-row items-center gap-2">
        <MessagesSquare size={14} color={colors.mutedForeground} />
        <Text variant="muted" className="text-xs">
          {question.answersCount ?? 0} answers · {question.votesScore ?? 0} votes
        </Text>
      </View>
    </View>
  );
}

export function QuestionList({ questions }: { questions: QuestionSummary[] }) {
  const colors = useThemeColors();

  if (questions.length === 0) {
    return (
      <View className="items-center gap-2 py-8">
        <MessagesSquare size={28} color={colors.mutedForeground} />
        <Text variant="muted">No questions yet</Text>
      </View>
    );
  }

  return (
    <View className="gap-2">
      {questions.filter(Boolean).map((q, i) => (
        <QuestionRow key={q._id ?? q.id ?? String(i)} question={q} />
      ))}
    </View>
  );
}

export function DashboardSkeleton({ stats }: { stats: number }) {
  return (
    <CardContent className="gap-4 px-0">
      <View className="flex-row flex-wrap gap-3">
        {Array.from({ length: stats }, (_, i) => (
          <Skeleton key={i} className="h-36 min-w-[45%] flex-1 rounded-lg" />
        ))}
      </View>
      <Skeleton className="h-40 w-full rounded-lg" />
      <Skeleton className="h-48 w-full rounded-lg" />
    </CardContent>
  );
}
