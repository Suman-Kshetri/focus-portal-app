import { router, Stack, useFocusEffect } from 'expo-router';
import { ArrowLeft, BellOff, CheckCheck, Trash2 } from 'lucide-react-native';
import { useCallback, useEffect } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useNotifications, type AppNotification } from '@/hooks/useNotifications';
import { useThemeColors } from '@/lib/theme';

const ACTION: Record<AppNotification['type'], string> = {
  follow: 'started following you',
  answer: 'answered your question',
  comment: 'commented',
  vote: 'upvoted your post',
  accepted_answer: 'accepted your answer',
};

function senderName({ from }: AppNotification): string {
  const full = from.fullName || [from.firstName, from.lastName].filter(Boolean).join(' ');
  return full || from.username || 'Someone';
}

function timeAgo(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

function open(notification: AppNotification) {
  const { type, question, from } = notification;
  if (type === 'follow') {
    if (from.username) router.push(`/user/${encodeURIComponent(from.username)}` as never);
  } else if (question) {
    router.push(`/question/${question.id}` as never);
  }
}

type RowProps = {
  item: AppNotification;
  onPress: (item: AppNotification) => void;
  onRemove: (item: AppNotification) => void;
};

function Row({ item, onPress, onRemove }: RowProps) {
  const colors = useThemeColors();
  const name = senderName(item);
  const avatar = item.from.avatar || item.from.profilePicture;

  return (
    <View
      className={`flex-row items-center rounded-lg border border-border ${item.isRead ? 'bg-card' : 'bg-muted'}`}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.isRead ? '' : 'Unread. '}${name} ${ACTION[item.type]}`}
        onPress={() => onPress(item)}
        className="flex-1 flex-row items-center gap-3 p-3 active:opacity-80"
      >
        <View className="size-11 items-center justify-center overflow-hidden rounded-full bg-background">
          {avatar ? (
            <Image source={{ uri: avatar }} className="size-11" />
          ) : (
            <Text className="font-semibold text-muted-foreground">
              {name.charAt(0).toUpperCase()}
            </Text>
          )}
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-sm">
            <Text className="text-sm font-semibold">{name}</Text> {ACTION[item.type]}
          </Text>
          {!!item.question?.title && (
            <Text variant="muted" className="text-xs" numberOfLines={1}>
              {item.question.title}
            </Text>
          )}
          <Text variant="muted" className="text-xs">
            {timeAgo(item.createdAt)}
          </Text>
        </View>
        {!item.isRead && <View className="size-2 rounded-full bg-primary" />}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete notification"
        onPress={() => onRemove(item)}
        className="p-3 active:opacity-60"
      >
        <Trash2 size={18} color={colors.mutedForeground} />
      </Pressable>
    </View>
  );
}

export default function NotificationsScreen() {
  const colors = useThemeColors();
  const {
    items,
    hasMore,
    loading,
    refreshing,
    loadingMore,
    error,
    reload,
    loadMore,
    markRead,
    markAllRead,
    remove,
  } = useNotifications();

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  // The server drops rows for deleted users or questions, so a page can arrive empty.
  useEffect(() => {
    if (!loading && !error && items.length === 0 && hasMore) void loadMore();
  }, [loading, error, items.length, hasMore, loadMore]);

  const onPress = (item: AppNotification) => {
    markRead(item);
    open(item);
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-row items-center gap-3 px-4 py-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))}
          className="size-10 items-center justify-center rounded-lg border border-border bg-card"
        >
          <ArrowLeft size={20} color={colors.primary} />
        </Pressable>
        <Text variant="large" className="flex-1">
          Notifications
        </Text>
        {items.some((item) => !item.isRead) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mark all as read"
            onPress={markAllRead}
            className="size-10 items-center justify-center rounded-lg border border-border bg-card"
          >
            <CheckCheck size={20} color={colors.primary} />
          </Pressable>
        )}
      </View>

      {!!error && (
        <View className="gap-2 px-4 pb-2">
          <Text className="text-center text-destructive">{error}</Text>
          <Button variant="outline" onPress={() => void reload('pull')}>
            <Text>Retry</Text>
          </Button>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <Row item={item} onPress={onPress} onRemove={remove} />}
          contentContainerClassName="gap-2 px-4 pb-6"
          onEndReached={() => {
            if (!error) void loadMore();
          }}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void reload('pull')} />
          }
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={colors.primary} /> : undefined
          }
          ListEmptyComponent={
            error || hasMore ? undefined : (
              <View className="items-center gap-2 py-16">
                <BellOff size={28} color={colors.mutedForeground} />
                <Text variant="muted">No notifications yet</Text>
              </View>
            )
          }
        />
      )}
    </SafeAreaView>
  );
}
