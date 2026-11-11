import { router, Stack, useFocusEffect, type Href } from 'expo-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Download,
  FilePlus,
  FolderInput,
  FolderPlus,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import {
  fileApi,
  folderApi,
  type FolderContents,
  type FolderWithPath,
  type PathStep,
} from '@/api/files.api';
import { formatSize, GridItem, ListItem, nameOf, type Row } from './items';
import { Sheet, SheetOption } from './sheet';
import { pickAndUpload, reconcilePendingUploads } from '@/lib/upload';

type Dialog =
  | { type: 'actions'; row: Row }
  | { type: 'rename'; row: Row }
  | { type: 'move'; row: Row; targets: FolderWithPath[] }
  | { type: 'new-folder' }
  | { type: 'new-file' }
  | { type: 'create' }
  | null;

const showError = (error: unknown) =>
  Alert.alert('Files', error instanceof Error ? error.message : 'Something went wrong');

type Props = {
  folderId: string | null;
  grid: boolean;
  onGridChange: (grid: boolean) => void;
};

export function FilesScreen({ folderId, grid, onGridChange }: Props) {
  const [contents, setContents] = useState<FolderContents | null>(null);
  const [path, setPath] = useState<PathStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [ascending, setAscending] = useState(true);
  const insets = useSafeAreaInsets();
  const dialogRef = useRef<Dialog>(null);
  const pendingDialog = useRef<Dialog>(null);
  const pendingAlert = useRef<(() => void) | null>(null);
  const loadGeneration = useRef(0);

  const setDialogState = (next: Dialog) => {
    dialogRef.current = next;
    setDialog(next);
  };

  const openDialog = (next: Dialog) => {
    if (Platform.OS === 'ios' && dialogRef.current !== null) {
      pendingDialog.current = next;
      setDialogState(null);
      return;
    }
    setDialogState(next);
  };

  const closeDialog = () => {
    if (dialogRef.current !== null) setDialogState(null);
  };

  const handleSheetDismiss = () => {
    if (pendingDialog.current) {
      const next = pendingDialog.current;
      pendingDialog.current = null;
      setDialogState(next);
      return;
    }
    if (pendingAlert.current) {
      const show = pendingAlert.current;
      pendingAlert.current = null;
      show();
    }
  };

  const load = useCallback(async () => {
    const generation = ++loadGeneration.current;
    setLoading(true);
    try {
      const [next, steps] = await Promise.all([
        folderApi.contents(folderId),
        folderId ? folderApi.path(folderId) : Promise.resolve([]),
      ]);
      if (generation !== loadGeneration.current) return;
      setContents(next);
      setPath(steps);
    } catch (error) {
      if (generation !== loadGeneration.current) return;
      showError(error);
    } finally {
      if (generation === loadGeneration.current) setLoading(false);
    }
  }, [folderId]);

  useEffect(
    () => () => {
      loadGeneration.current += 1;
    },
    [folderId],
  );

  // Reloads when you come back from a subfolder or the editor.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        await reconcilePendingUploads().catch(() => 0);
        if (active) await load();
      })();
      return () => {
        active = false;
      };
    }, [load]),
  );

  const run = async (action: () => Promise<unknown>) => {
    closeDialog();
    try {
      await action();
      await load();
    } catch (error) {
      showError(error);
    }
  };

  const upload = async () => {
    setUploading('Preparing…');
    try {
      const failures = await pickAndUpload(folderId, setUploading);
      if (failures.length) Alert.alert('Upload', failures.join('\n'));
      await load();
    } catch (error) {
      showError(error);
    } finally {
      setUploading(null);
    }
  };

  // A tab holds one screen, so moving between folders only changes the params.
  const openFolder = (id: string) => router.setParams({ folderId: id });
  const parentId = contents?.folder?.parentFolder ?? '';

  // Android back button goes up one folder instead of leaving the tab.
  useFocusEffect(
    useCallback(() => {
      if (!folderId) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        router.setParams({ folderId: parentId });
        return true;
      });
      return () => subscription.remove();
    }, [folderId, parentId]),
  );

  const openUrl = (request: Promise<{ url: string }>) =>
    request.then(({ url }) => Linking.openURL(url)).catch(showError);

  const open = (row: Row) => {
    if (row.kind === 'folder') return openFolder(row.item._id);
    const { _id, type, editable } = row.item;
    if ((type === 'md' || type === 'txt') && !editable) {
      void openUrl(fileApi.downloadUrl(_id));
      return;
    }
    if (type === 'md' || type === 'txt' || type === 'docx' || type === 'image' || type === 'pdf') {
      // Cast: the generated route types can lag behind new route files.
      router.push(`/file/${_id}` as Href);
    } else {
      void openUrl(fileApi.downloadUrl(_id));
    }
  };

  const startRename = (row: Row) => {
    setText(nameOf(row));
    openDialog({ type: 'rename', row });
  };

  const startMove = async (row: Row) => {
    try {
      const all = await folderApi.allWithPaths();
      // A folder cannot move into itself or its own subfolders.
      const targets =
        row.kind === 'folder'
          ? all.filter((f) => !f.pathArray.some((step) => step.id === row.item._id))
          : all;
      openDialog({ type: 'move', row, targets });
    } catch (error) {
      showError(error);
    }
  };

  const moveTo = (row: Row, target: string | null) =>
    run(() =>
      row.kind === 'folder'
        ? folderApi.move(row.item._id, target)
        : fileApi.move(row.item._id, target),
    );

  const confirmDelete = (row: Row) => {
    const ask = () =>
      Alert.alert('Delete', `Delete "${nameOf(row)}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            void run(() =>
              row.kind === 'folder' ? folderApi.remove(row.item._id) : fileApi.remove(row.item._id),
            ),
        },
      ]);
    pendingDialog.current = null;
    if (Platform.OS === 'ios' && dialogRef.current !== null) {
      pendingAlert.current = ask;
      setDialogState(null);
    } else {
      setDialogState(null);
      ask();
    }
  };

  const startCreate = (type: 'new-folder' | 'new-file') => {
    setText('');
    openDialog({ type });
  };

  const submitText = () => {
    const value = text.trim();
    if (!value || !dialog) return;
    if (dialog.type === 'new-folder') {
      void run(() => folderApi.create(value, folderId));
    } else if (dialog.type === 'rename') {
      const { row } = dialog;
      void run(() =>
        row.kind === 'folder'
          ? folderApi.rename(row.item._id, value)
          : fileApi.rename(row.item._id, value),
      );
    }
  };

  const createFile = (type: 'md' | 'txt' | 'xlsx') => {
    const value = text.trim();
    if (!value) return Alert.alert('Files', 'Enter a name first');
    void run(() => fileApi.create(value, type, folderId));
  };

  // Folders stay above files; both follow the chosen name order.
  const sortAndFilter = (rows: Row[]) =>
    rows
      .filter((row) => nameOf(row).toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => nameOf(a).localeCompare(nameOf(b)) * (ascending ? 1 : -1));

  const rows: Row[] = [
    ...sortAndFilter((contents?.subFolders ?? []).map((item): Row => ({ kind: 'folder', item }))),
    ...sortAndFilter((contents?.files ?? []).map((item): Row => ({ kind: 'file', item }))),
  ];

  const textDialog =
    dialog?.type === 'new-folder' || dialog?.type === 'new-file' || dialog?.type === 'rename';

  const Item = grid ? GridItem : ListItem;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 8 }}>
      <Stack.Screen options={{ headerShown: false }} />

      <View className="gap-3 px-4">
        <View className="flex-row items-center gap-2">
          {folderId && (
            <Pressable
              className="rounded-full p-1 active:bg-accent"
              accessibilityLabel="Back"
              onPress={() => router.setParams({ folderId: parentId })}
            >
              <Icon as={ArrowLeft} className="size-6 text-foreground" />
            </Pressable>
          )}
          <Text className="flex-1 text-2xl font-bold text-foreground" numberOfLines={1}>
            {contents?.folder?.folderName ?? 'My Files'}
          </Text>
          {contents && (
            <Text className="text-xs text-muted-foreground">
              {formatSize(contents.usage.usedBytes)} / {formatSize(contents.usage.quotaBytes)}
            </Text>
          )}
        </View>

        {path.length > 0 && (
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {['My Files', ...path.map((step) => step.name)].join(' / ')}
          </Text>
        )}

        <View className="flex-row items-center gap-2 rounded-full bg-secondary px-4">
          <Icon as={Search} className="size-5 text-muted-foreground" />
          <TextInput
            className={cn(
              'flex-1 py-3 text-secondary-foreground',
              'placeholder:text-muted-foreground',
            )}
            placeholder="Search in this folder"
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <View className="flex-row items-center justify-between">
          <Pressable
            className="flex-row items-center gap-1 py-1"
            accessibilityLabel="Change sort order"
            onPress={() => setAscending((value) => !value)}
          >
            <Text className="font-medium text-foreground">Name</Text>
            <Icon as={ascending ? ArrowUp : ArrowDown} className="size-4 text-foreground" />
          </Pressable>
          <Pressable
            className="rounded-full p-2 active:bg-accent"
            accessibilityLabel={grid ? 'Show as list' : 'Show as grid'}
            onPress={() => onGridChange(!grid)}
          >
            <Icon as={grid ? List : LayoutGrid} className="size-5 text-foreground" />
          </Pressable>
        </View>

        {uploading !== null && (
          <Text className="text-sm text-muted-foreground">Uploading {uploading}</Text>
        )}
      </View>

      <FlatList
        key={grid ? 'grid' : 'list'}
        data={rows}
        numColumns={grid ? 2 : 1}
        keyExtractor={(row) => row.item._id}
        contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: insets.bottom + 96 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={
          loading ? undefined : (
            <Text className="py-12 text-center text-muted-foreground">
              {query ? 'No matches.' : 'This folder is empty.'}
            </Text>
          )
        }
        renderItem={({ item: row }) => (
          <Item
            row={row}
            onOpen={() => open(row)}
            onActions={() => openDialog({ type: 'actions', row })}
          />
        )}
      />

      <Pressable
        className="absolute right-5 size-14 items-center justify-center rounded-2xl bg-primary shadow-lg active:opacity-80"
        style={{ bottom: insets.bottom + 20 }}
        accessibilityLabel="Add"
        disabled={uploading !== null}
        onPress={() => openDialog({ type: 'create' })}
      >
        <Icon as={Plus} className="size-7 text-primary-foreground" />
      </Pressable>

      <Sheet
        visible={dialog?.type === 'create'}
        title="Add"
        onClose={closeDialog}
        onDismiss={handleSheetDismiss}
      >
        <SheetOption
          icon={Upload}
          label="Upload files"
          onPress={() => {
            closeDialog();
            // Let the sheet close before the system picker opens.
            setTimeout(() => void upload(), 300);
          }}
        />
        <SheetOption
          icon={FolderPlus}
          label="New folder"
          onPress={() => startCreate('new-folder')}
        />
        <SheetOption icon={FilePlus} label="New file" onPress={() => startCreate('new-file')} />
      </Sheet>

      <Sheet
        visible={dialog?.type === 'actions'}
        title={dialog?.type === 'actions' ? nameOf(dialog.row) : ''}
        onClose={closeDialog}
        onDismiss={handleSheetDismiss}
      >
        {dialog?.type === 'actions' && (
          <>
            <SheetOption icon={Pencil} label="Rename" onPress={() => startRename(dialog.row)} />
            <SheetOption
              icon={FolderInput}
              label="Move"
              onPress={() => void startMove(dialog.row)}
            />
            {dialog.row.kind === 'file' && (
              <SheetOption
                icon={Download}
                label="Download"
                onPress={() => {
                  const { _id } = dialog.row.item;
                  closeDialog();
                  void openUrl(fileApi.downloadUrl(_id));
                }}
              />
            )}
            <SheetOption
              icon={Trash2}
              label="Delete"
              destructive
              onPress={() => confirmDelete(dialog.row)}
            />
          </>
        )}
      </Sheet>

      <Sheet
        visible={dialog?.type === 'move'}
        title="Move to"
        onClose={closeDialog}
        onDismiss={handleSheetDismiss}
      >
        {dialog?.type === 'move' && (
          <>
            <SheetOption label="My Files" onPress={() => void moveTo(dialog.row, null)} />
            {dialog.targets.map((target) => (
              <SheetOption
                key={target.id}
                label={target.path}
                onPress={() => void moveTo(dialog.row, target.id)}
              />
            ))}
          </>
        )}
      </Sheet>

      <Sheet
        visible={textDialog}
        centered
        title={
          dialog?.type === 'rename'
            ? 'Rename'
            : dialog?.type === 'new-file'
              ? 'New file'
              : 'New folder'
        }
        onClose={closeDialog}
        onDismiss={handleSheetDismiss}
      >
        <TextInput
          className={cn(
            'mb-2 rounded-lg border border-input bg-background px-3 py-2 text-foreground',
            'placeholder:text-muted-foreground',
          )}
          placeholder="Name"
          autoFocus
          value={text}
          onChangeText={setText}
        />
        {dialog?.type === 'new-file' ? (
          <>
            <SheetOption label="Create Markdown note" onPress={() => createFile('md')} />
            <SheetOption label="Create text file" onPress={() => createFile('txt')} />
            {/* <SheetOption label="Create spreadsheet" onPress={() => createFile('xlsx')} /> */}
          </>
        ) : (
          <SheetOption label="Save" onPress={submitText} />
        )}
      </Sheet>
    </View>
  );
}
