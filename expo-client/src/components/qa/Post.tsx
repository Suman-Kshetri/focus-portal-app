// components/qa/Post.tsx
import React, { memo, useRef, useMemo } from 'react';
import { useTheme, type Theme } from '@/lib/qa-theme';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowBigDown, ArrowBigUp, CircleCheck, MessageCircle, Trash2 } from 'lucide-react-native';
import { qa, type Author, type Vote } from '@/lib/qa';

function PostImage({ uri, style }: { uri: string; style: any }) {
  const [failed, setFailed] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  if (failed) {
    return (
      <View style={[style, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: '#888', fontSize: 12 }}>Image unavailable</Text>
      </View>
    );
  }
  return (
    <>
      <Pressable
        style={style}
        onPress={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        accessibilityRole="imagebutton"
        accessibilityLabel="Open image preview"
      >
        <Image
          source={{ uri }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
          onError={(e) => {
            console.warn('Image failed:', uri, e.error);
            setFailed(true);
          }}
          accessibilityIgnoresInvertColors
        />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={previewStyles.backdrop} onPress={() => setOpen(false)}>
          <Image
            source={{ uri }}
            style={previewStyles.image}
            contentFit="contain"
            accessibilityIgnoresInvertColors
          />
        </Pressable>
      </Modal>
    </>
  );
}

const previewStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString();
};

export function Avatar({ author, onPress }: { author: Author; onPress?: () => void }) {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const content = author?.avatar ? (
    <Image source={{ uri: author.avatar }} style={s.avatar} />
  ) : (
    <View style={[s.avatar, s.fallback]}>
      <Text style={s.name}>{author?.username[0]?.toUpperCase() ?? '?'}</Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel="Open profile"
    >
      {content}
    </Pressable>
  );
}

type Votable = {
  id: string;
  votesScore: number;
  upvotes?: number;
  downvotes?: number;
  myVote: Vote;
};

function VoteBar({
  kind,
  item,
  onChange,
}: {
  kind: 'questions' | 'answers';
  item: Votable;
  onChange: (id: string, p: Partial<Votable>) => void;
}) {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const busy = useRef(false);
  const cast = async (pressed: 1 | -1) => {
    if (busy.current) return;
    busy.current = true;
    const { myVote, votesScore, upvotes, downvotes } = item;
    const next: Vote = myVote === pressed ? 0 : pressed;
    // How one side's count moves when the vote changes from myVote to next.
    const moved = (side: 1 | -1) => Number(next === side) - Number(myVote === side);
    const split = upvotes !== undefined && downvotes !== undefined;

    onChange(item.id, {
      myVote: next,
      votesScore: votesScore + next - myVote,
      ...(split ? { upvotes: upvotes + moved(1), downvotes: downvotes + moved(-1) } : {}),
    });
    try {
      const saved = await qa.vote(kind, item.id, next);
      // Replace the guess with the server totals, which include other people's votes.
      onChange(item.id, {
        votesScore: saved.votesScore,
        ...(split ? { upvotes: saved.upvotes, downvotes: saved.downvotes } : {}),
      });
    } catch (e) {
      onChange(item.id, { myVote, votesScore, upvotes, downvotes });
      Alert.alert('Vote not saved', (e as Error).message);
    } finally {
      busy.current = false;
    }
  };
  const up = item.myVote === 1;
  const down = item.myVote === -1;
  const split = item.upvotes !== undefined && item.downvotes !== undefined;
  return (
    <View style={s.row}>
      <Pressable
        hitSlop={8}
        onPress={() => cast(1)}
        accessibilityRole="button"
        accessibilityLabel="Upvote"
        style={s.row}
      >
        <ArrowBigUp size={20} color={up ? c.up : c.dim} fill={up ? c.up : 'none'} />
        {split && <Text style={[s.dim, up && { color: c.up }]}>{item.upvotes}</Text>}
      </Pressable>
      {!split && (
        <Text style={[s.dim, up && { color: c.up }, down && { color: c.down }]}>
          {item.votesScore}
        </Text>
      )}
      <Pressable
        hitSlop={8}
        onPress={() => cast(-1)}
        accessibilityRole="button"
        accessibilityLabel="Downvote"
        style={s.row}
      >
        <ArrowBigDown size={20} color={down ? c.down : c.dim} fill={down ? c.down : 'none'} />
        {split && <Text style={[s.dim, down && { color: c.down }]}>{item.downvotes}</Text>}
      </Pressable>
    </View>
  );
}

type PostProps = Votable & {
  author: Author;
  createdAt: string;
  body: string;
  title?: string;
  tags?: string[];
  images?: string[];
  answersCount?: number;
  isAccepted?: boolean;
  acceptedAnswerId?: string | null;
};

// memo: a row re-renders only when its own props change.
export const Post = memo(function Post({
  item,
  kind,
  onChange,
  onPress,
  onAccept,
  onDelete,
  accepted,
  full,
}: {
  item: PostProps;
  kind: 'questions' | 'answers';
  onChange: (id: string, p: Partial<Votable>) => void;
  onPress?: (id: string) => void;
  onAccept?: (id: string, accepted: boolean) => void;
  onDelete?: (id: string) => void;
  accepted?: boolean;
  full?: boolean;
}) {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const router = useRouter();
  const openProfile = item.author?.username
    ? () => router.push(`/user/${encodeURIComponent(item.author!.username)}`)
    : undefined;
  return (
    <Pressable onPress={() => onPress?.(item.id)} disabled={!onPress} style={s.post}>
      <Avatar author={item.author} onPress={openProfile} />
      <View style={s.main}>
        <View style={s.headerRow}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              openProfile?.();
            }}
            disabled={!openProfile}
            style={s.authorTap}
            hitSlop={2}
          >
            <Text numberOfLines={1} style={s.dim}>
              <Text style={s.name}>
                {item.author?.fullName || item.author?.username || 'Deleted user'}
              </Text>
              {item.author ? `  @${item.author.username}` : ''}
            </Text>
          </Pressable>
          <Text style={s.dim}> · {ago(item.createdAt)}</Text>
        </View>
        {accepted && <Text style={{ color: c.accent }}>Accepted answer</Text>}
        {item.title && <Text style={s.title}>{item.title}</Text>}
        <Text style={s.body} numberOfLines={full || kind === 'answers' ? undefined : 4}>
          {item.body}
        </Text>
        {!!item.tags?.length && (
          <Text style={s.tags}>{item.tags.map((t) => `#${t}`).join('  ')}</Text>
        )}
        {!!item.images?.length && (
          <View style={s.grid}>
            {item.images.map((uri) => (
              <PostImage
                key={uri}
                uri={uri}
                style={[s.image, item.images!.length === 1 && s.imageSingle]}
              />
            ))}
          </View>
        )}
        <View style={s.actions}>
          {kind === 'questions' && (
            <View style={s.row}>
              <MessageCircle size={17} color={item.acceptedAnswerId ? c.accent : c.dim} />
              <Text style={s.dim}>{item.answersCount}</Text>
            </View>
          )}
          <VoteBar kind={kind} item={item} onChange={onChange} />
          {onAccept && (
            <Pressable hitSlop={8} onPress={() => onAccept(item.id, !!accepted)} style={s.row}>
              <CircleCheck size={18} color={accepted ? c.accent : c.dim} />
              <Text style={s.dim}>{accepted ? 'Unaccept' : 'Accept'}</Text>
            </Pressable>
          )}
          {kind === 'questions' && onDelete && (
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Delete question"
              onPress={(e) => {
                e.stopPropagation();
                onDelete(item.id);
              }}
              style={s.row}
            >
              <Trash2 size={17} color={c.dim} />
              <Text style={s.dim}>Delete</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
});

const styles = (c: Theme) =>
  StyleSheet.create({
    post: {
      flexDirection: 'row',
      gap: 10,
      padding: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.line,
    },
    main: { flex: 1, gap: 4 },
    headerRow: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
    authorTap: { flexShrink: 1 },
    avatar: { width: 40, height: 40, borderRadius: 20 },
    fallback: { backgroundColor: c.line, alignItems: 'center', justifyContent: 'center' },
    name: { color: c.text, fontWeight: '700', fontSize: 15 },
    title: { color: c.text, fontWeight: '700', fontSize: 16 },
    body: { color: c.text, fontSize: 15, lineHeight: 21 },
    dim: { color: c.dim, fontSize: 13 },
    tags: { color: c.primary, fontSize: 14 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
    image: {
      width: '49%',
      aspectRatio: 16 / 10,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: c.line,
    },
    imageSingle: { width: '100%', aspectRatio: 16 / 9 },
    actions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 8,
      paddingRight: 24,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  });
