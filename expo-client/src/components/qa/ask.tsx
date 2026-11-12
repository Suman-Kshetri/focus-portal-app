import { useState, useMemo } from 'react';
import { useTheme, type Theme } from '@/lib/qa-theme';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, X } from 'lucide-react-native';
import { Stack, useRouter } from 'expo-router';
import { publish, qa } from '@/lib/qa';

const MAX_IMAGES = 4;

export default function AskScreen() {
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const [sending, setSending] = useState(false);
  const [images, setImages] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [focused, setFocused] = useState('');
  const ready = title.trim().length >= 10 && !!body.trim() && !sending;

  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMAGES - images.length,
      quality: 0.7,
    });
    if (result.canceled) return;
    setImages((old) => [...old, ...result.assets].slice(0, MAX_IMAGES));
  };

  // Shared look and focus highlight for the three fields
  const field = (name: string) => ({
    style: [s.input, focused === name && s.focused],
    onFocus: () => setFocused(name),
    onBlur: () => setFocused(''),
    placeholderTextColor: c.dim,
  });

  const post = async () => {
    setSending(true);
    try {
      const cleanTags = tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .join(',');
      const form = new FormData();
      form.append('title', title.trim());
      form.append('body', body.trim());
      form.append('tags', cleanTags);
      // "images" must match the field name in questionImages.middleware.ts
      // On native, multer expects { uri, name, type } (not a Blob/File instance).
      for (const [index, asset] of images.entries()) {
        const name =
          asset.fileName || asset.uri.split('/').pop() || `image-${index}.jpg`;
        const ext = name.split('.').pop()?.toLowerCase();
        const type =
          asset.mimeType ||
          (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');

        // Build a multipart file part with an explicit filename + MIME type.
        // The previous approach passed an expo-file-system File object, which React
        // Native's FormData bridge can serialize without filename/type metadata;
        // multer then skips the part (req.files stays empty) and the question is
        // created with no images.
        if (Platform.OS === 'web') {
          const pickedFile = (asset as ImagePicker.ImagePickerAsset & { file?: globalThis.File }).file;
          if (pickedFile) {
            form.append('images', pickedFile);
          } else {
            const res = await fetch(asset.uri);
            const blob = await res.blob();
            form.append('images', new globalThis.File([blob], name, { type: blob.type || type }));
          }
        } else {
          // React Native's fetch FormData expects { uri, name, type } for file parts.
          form.append('images', { uri: asset.uri, name, type } as unknown as Blob);
        }
      }
      publish(await qa.ask(form), true);
      router.back();
    } catch (e) {
      Alert.alert('Question not posted', (e as Error).message);
      setSending(false);
    }
  };

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Ask',
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.text,
          headerRight: () => (
            <Pressable onPress={post} disabled={!ready} style={[s.button, !ready && s.off]}>
              <Text style={s.buttonText}>Post</Text>
            </Pressable>
          ),
        }}
      />
      <View style={s.group}>
        <Text style={s.label}>Title</Text>
        <TextInput
          {...field('title')}
          value={title}
          onChangeText={setTitle}
          maxLength={150}
          placeholder="What do you want to know?"
        />
        <Text style={s.hint}>At least 10 characters</Text>
      </View>
      <View style={s.group}>
        <Text style={s.label}>Details</Text>
        <TextInput
          {...field('body')}
          style={[...field('body').style, s.body]}
          value={body}
          onChangeText={setBody}
          maxLength={5000}
          multiline
          placeholder="Describe your question"
        />
      </View>
      <View style={s.group}>
        <Text style={s.label}>Tags</Text>
        <TextInput
          {...field('tags')}
          value={tags}
          onChangeText={setTags}
          autoCapitalize="none"
          placeholder="react, database, exam"
        />
        <Text style={s.hint}>Up to 5, separated by commas</Text>
      </View>
      <View style={s.photos}>
        {images.map((asset) => (
          <View key={asset.uri}>
            <Image source={{ uri: asset.uri }} style={s.thumb} />
            <Pressable
              style={s.remove}
              hitSlop={10}
              accessibilityLabel="Remove photo"
              onPress={() => setImages((old) => old.filter((a) => a.uri !== asset.uri))}
            >
              <X size={14} color={c.onPrimary} />
            </Pressable>
          </View>
        ))}
        {images.length < MAX_IMAGES && (
          <Pressable style={[s.thumb, s.add]} onPress={pickImages} accessibilityLabel="Add photos">
            <ImagePlus size={22} color={c.dim} />
            <Text style={s.hint}>
              {images.length}/{MAX_IMAGES}
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = (c: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 16 },
    group: { gap: 6 },
    label: { color: c.text, fontSize: 14, fontWeight: '600' },
    hint: { color: c.dim, fontSize: 12 },
    input: {
      color: c.text,
      backgroundColor: c.muted,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 16,
    },
    focused: { borderColor: c.primary },
    body: { minHeight: 140, textAlignVertical: 'top' },
    photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    thumb: { width: 76, height: 76, borderRadius: 10 },
    add: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.dim,
    },
    remove: {
      position: 'absolute',
      top: 4,
      right: 4,
      borderRadius: 10,
      padding: 3,
      backgroundColor: c.primary,
    },
    button: {
      backgroundColor: c.primary,
      borderRadius: 18,
      paddingHorizontal: 16,
      paddingVertical: 7,
    },
    off: { opacity: 0.5 },
    buttonText: { color: c.onPrimary, fontWeight: '700' },
  });
