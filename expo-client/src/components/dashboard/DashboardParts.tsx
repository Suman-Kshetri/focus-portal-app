import { Link } from 'expo-router';
import { CircleCheck, MessagesSquare, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import type { QuestionSummary } from '@/hooks/useDashboard';
import { useThemeColors } from '@/lib/theme';

export type Stat = { label: string; value: number; icon: LucideIcon; color: string };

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

export type AdminUserRow = {
  _id: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  profilePicture?: string;
  role?: 'user' | 'admin';
};

export function AdminUserList({ users }: { users: AdminUserRow[] }) {
  if (users.length === 0) {
    return (
      <Text variant="muted" className="py-8 text-center">
        No users yet
      </Text>
    );
  }

  return (
    <View className="gap-2">
      {users.map((u) => {
        const name =
          [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username || u.email || u._id;
        const username = u.username;
        const row = (
          <View className="flex-row items-center gap-3 rounded-lg border border-border bg-muted p-3">
            <View className="size-11 items-center justify-center overflow-hidden rounded-full bg-card">
              {u.profilePicture ? (
                <Image source={{ uri: u.profilePicture }} className="size-11" />
              ) : (
                <Text className="font-semibold text-muted-foreground">
                  {name.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View className="flex-1">
              <Text className="font-medium" numberOfLines={1}>
                {name}
              </Text>
              <Text variant="muted" className="text-xs" numberOfLines={1}>
                {username ? `@${username}` : u.email ?? 'No username'}
                {u.email && username ? ` · ${u.email}` : ''}
              </Text>
            </View>
            {u.role === 'admin' ? (
              <View className="rounded-full bg-card px-2 py-1">
                <Text className="text-[11px] font-semibold text-muted-foreground">Admin</Text>
              </View>
            ) : null}
          </View>
        );

        if (!username) return <View key={u._id}>{row}</View>;
        return (
          <Link key={u._id} href={`/user/${encodeURIComponent(username)}` as never} asChild>
            <Pressable accessibilityRole="button" className="active:opacity-80">
              {row}
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

function QuestionRow({ question }: { question: QuestionSummary }) {
  if (!question) return null;
  const id = question.id ?? question._id;
  const author = question.author;
  const authorName = author?.fullName || (author?.username ? `@${author.username}` : 'Deleted user');
  const initials = (author?.fullName || author?.username || '?').charAt(0).toUpperCase();
  const solved = !!question.acceptedAnswerId;

  const content = (
    <View className="gap-2 rounded-lg border border-border bg-muted p-3">
      <View className="flex-row items-center gap-3">
        <View className="size-11 items-center justify-center overflow-hidden rounded-full bg-card">
          {author?.avatar ? (
            <Image source={{ uri: author.avatar }} className="size-11" />
          ) : (
            <Text className="font-semibold text-muted-foreground">{initials}</Text>
          )}
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-semibold" numberOfLines={1}>
            {authorName}
          </Text>
          {!!author?.username && (
            <Text variant="muted" className="text-xs" numberOfLines={1}>
              @{author.username}
            </Text>
          )}
        </View>
        {solved ? <CircleCheck size={18} color={ACCENT} /> : null}
      </View>
      <View className="gap-1">
        <Text numberOfLines={2} className="font-medium">
          {question.title ?? 'Untitled question'}
        </Text>
        <Text variant="muted" className="text-xs" numberOfLines={3}>
          {question.body ?? ''}
        </Text>
      </View>
      <Text variant="muted" className="text-xs">
        ...more
      </Text>
    </View>
  );

  if (!id) return content;
  return (
    <Link href={`/question/${id}` as never} asChild>
      <Pressable accessibilityRole="button" className="active:opacity-80">
        {content}
      </Pressable>
    </Link>
  );
}

export function QuestionList({
  questions,
  emptyText = 'No questions yet',
}: {
  questions: QuestionSummary[];
  emptyText?: string;
}) {
  const colors = useThemeColors();

  if (questions.length === 0) {
    return (
      <View className="items-center gap-2 py-8">
        <MessagesSquare size={28} color={colors.mutedForeground} />
        <Text variant="muted" className="text-center">
          {emptyText}
        </Text>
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
