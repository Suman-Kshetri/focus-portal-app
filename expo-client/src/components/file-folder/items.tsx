import { EllipsisVertical, FileImage, FileSpreadsheet, FileText } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import type { FileItem, Folder } from '@/api/files.api';

export type Row = { kind: 'folder'; item: Folder } | { kind: 'file'; item: FileItem };

export const nameOf = (row: Row) =>
  row.kind === 'folder' ? row.item.folderName : row.item.fileName;

export const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// Full class names, so Tailwind can find them.
const FOLDER_COLORS = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5'];

/** The same folder always gets the same color. */
const folderColor = (id: string) =>
  FOLDER_COLORS[parseInt(id.slice(-4), 16) % FOLDER_COLORS.length];

const fileIcon = (file: FileItem) =>
  file.type === 'image' ? FileImage : file.type === 'xlsx' ? FileSpreadsheet : FileText;

function Artwork({ row, small }: { row: Row; small?: boolean }) {
  if (row.kind === 'file') {
    return (
      <Icon
        as={fileIcon(row.item)}
        className={`text-muted-foreground ${small ? 'size-7' : 'size-14'}`}
      />
    );
  }
  const color = folderColor(row.item._id);
  return (
    <View className={small ? 'w-8' : 'w-20'}>
      <View className={`w-2/5 rounded-t-md ${color} ${small ? 'h-1.5' : 'h-3'}`} />
      <View className={`rounded-md rounded-tl-none ${color} ${small ? 'h-5' : 'h-12'}`} />
    </View>
  );
}

type ItemProps = { row: Row; onOpen: () => void; onActions: () => void };

const detail = (row: Row) =>
  row.kind === 'folder'
    ? formatDate(row.item.updatedAt)
    : `${formatSize(row.item.size)} · ${formatDate(row.item.updatedAt)}`;

function ActionsButton({ row, onActions }: Pick<ItemProps, 'row' | 'onActions'>) {
  return (
    <Pressable
      className="rounded-full p-2 active:bg-accent"
      accessibilityLabel={`Actions for ${nameOf(row)}`}
      onPress={onActions}
    >
      <Icon as={EllipsisVertical} className="size-5 text-muted-foreground" />
    </Pressable>
  );
}

export function GridItem({ row, onOpen, onActions }: ItemProps) {
  return (
    <View className="w-1/2 p-1.5">
      <Pressable
        className="rounded-lg border border-border bg-card p-3 active:opacity-70"
        onPress={onOpen}
        onLongPress={onActions}
      >
        <View className="h-20 items-center justify-center">
          <Artwork row={row} />
        </View>
        <View className="mt-2 flex-row items-center">
          <View className="flex-1">
            <Text className="font-semibold text-card-foreground" numberOfLines={1}>
              {nameOf(row)}
            </Text>
            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
              {detail(row)}
            </Text>
          </View>
          <ActionsButton row={row} onActions={onActions} />
        </View>
      </Pressable>
    </View>
  );
}

export function ListItem({ row, onOpen, onActions }: ItemProps) {
  return (
    <Pressable
      className="flex-row items-center gap-3 border-b border-border px-1.5 py-2 active:bg-accent"
      onPress={onOpen}
      onLongPress={onActions}
    >
      <View className="w-9 items-center">
        <Artwork row={row} small />
      </View>
      <View className="flex-1">
        <Text className="font-medium text-foreground" numberOfLines={1}>
          {nameOf(row)}
        </Text>
        <Text className="text-xs text-muted-foreground">{detail(row)}</Text>
      </View>
      <ActionsButton row={row} onActions={onActions} />
    </Pressable>
  );
}
