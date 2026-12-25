import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fileApi, type FileItem } from '@/api/files.api';
import { ImagePreview } from './image-preview';
import { MarkdownView, MONO_FONT } from './markdown-view';

type Mode = 'preview' | 'edit';

const showError = (error: unknown) =>
  Alert.alert('Files', error instanceof Error ? error.message : 'Something went wrong');

export function FileScreen({ id }: { id: string }) {
  const [file, setFile] = useState<FileItem | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [saved, setSaved] = useState('');
  const [mode, setMode] = useState<Mode>('preview');
  const [busy, setBusy] = useState(true);
  const insets = useSafeAreaInsets();

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const info = await fileApi.get(id);
      if (info.type === 'image') {
        setImageUrl((await fileApi.viewUrl(id)).url);
      } else {
        const data = await fileApi.content(id);
        setContent(data.content);
        setSaved(data.content);
        // A new, empty note opens straight in the editor.
        if (!data.content) setMode('edit');
      }
      setFile(info);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    try {
      setFile(await fileApi.edit(id, content));
      setSaved(content);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        {busy ? (
          <ActivityIndicator />
        ) : (
          <Text className="text-muted-foreground">Could not open this file.</Text>
        )}
      </View>
    );
  }

  const header = <Stack.Screen options={{ title: file.fileName }} />;

  if (imageUrl) {
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: insets.bottom }}>
        {header}
        <ImagePreview url={imageUrl} />
      </View>
    );
  }

  const isMarkdown = file.type === 'md';
  const canEdit = isMarkdown || file.type === 'txt';
  const dirty = content !== saved;
  const showPreview = isMarkdown && mode === 'preview';

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={insets.top + 56}
      className="flex-1 bg-background"
    >
      {header}
      <View className="flex-1 gap-3 px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        {isMarkdown && (
          <View className="flex-row rounded-lg bg-muted p-1">
            {(['edit', 'preview'] as const).map((value) => (
              <Pressable
                key={value}
                className={`flex-1 items-center rounded-md py-2 ${mode === value ? 'bg-background' : ''}`}
                onPress={() => setMode(value)}
              >
                <Text
                  className={
                    mode === value ? 'font-semibold text-foreground' : 'text-muted-foreground'
                  }
                >
                  {value === 'edit' ? 'Markdown' : 'Preview'}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {showPreview ? (
          <MarkdownView content={content} />
        ) : canEdit ? (
          <TextInput
            className="flex-1 rounded-lg border border-input bg-card p-3 text-card-foreground"
            style={{ fontFamily: MONO_FONT }}
            multiline
            textAlignVertical="top"
            autoCapitalize="none"
            autoCorrect={false}
            value={content}
            onChangeText={setContent}
          />
        ) : (
          <ScrollView>
            <Text className="text-foreground">{content}</Text>
          </ScrollView>
        )}

        {canEdit && (dirty || !showPreview) && (
          <Pressable
            className={`items-center rounded-lg bg-primary py-3 ${dirty && !busy ? '' : 'opacity-50'}`}
            disabled={!dirty || busy}
            onPress={save}
          >
            <Text className="font-semibold text-primary-foreground">
              {busy ? 'Saving…' : dirty ? 'Save' : 'Saved'}
            </Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
