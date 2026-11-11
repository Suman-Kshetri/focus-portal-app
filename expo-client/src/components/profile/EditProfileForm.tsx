import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { ArrowLeft, Camera } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { Text } from '@/components/ui/text';
import type { Me } from '@/hooks/useMe';
import { useThemeColors } from '@/lib/theme';
import { RemoveButton } from './RemoveButton';

const ACCENT = '#ff6900';
const ON_ACCENT = '#0c0a09';
const MAX_BYTES = 4 * 1024 * 1024; // must match multer's limit on the server
const USERNAME_RE = /^[a-z0-9._+-]{3,40}$/;

const FIELDS = [
  { key: 'firstName', label: 'First name', max: 50 },
  { key: 'lastName', label: 'Last name', max: 50 },
  { key: 'username', label: 'Username', max: 40 },
  { key: 'bio', label: 'Bio', max: 150 },
  { key: 'location', label: 'Location', max: 100 },
] as const;

const IMAGE_KEYS = ['profilePicture', 'bannerImage'] as const;
type ImageKey = (typeof IMAGE_KEYS)[number];
// undefined = unchanged, null = remove, asset = replace
type ImageEdits = Partial<Record<ImageKey, ImagePicker.ImagePickerAsset | null>>;
type UploadedImage = { assetKey: string; url: string };

const imageSize = (asset: ImagePicker.ImagePickerAsset) =>
  Platform.OS === 'web'
    ? (asset.file?.size ?? asset.fileSize ?? 0)
    : new File(asset.uri).size;

const imagePart = (asset: ImagePicker.ImagePickerAsset) =>
  Platform.OS === 'web' ? asset.file : (new File(asset.uri) as unknown as Blob);

const assetKey = (asset: ImagePicker.ImagePickerAsset) =>
  `${asset.uri}|${imageSize(asset)}|${asset.fileName ?? ''}`;

export function EditProfileForm({ user }: { user: Me }) {
  const api = useApi();
  const colors = useThemeColors();
  const [saving, setSaving] = useState(false);
  const [images, setImages] = useState<ImageEdits>({});
  const [form, setForm] = useState({
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
    username: user.username,
    bio: user.bio ?? '',
    location: user.location ?? '',
  });
  const uploadedRef = useRef<Partial<Record<ImageKey, UploadedImage>>>({});
  const uncommittedUrlsRef = useRef<Set<string>>(new Set());

  const deleteUnusedImage = useCallback(
    (url: string) => {
      void api(ENDPOINTS.users.upload, {
        method: 'DELETE',
        body: JSON.stringify({ url }),
      }).catch(() => null);
    },
    [api],
  );

  useEffect(
    () => () => {
      for (const url of uncommittedUrlsRef.current) deleteUnusedImage(url);
      uncommittedUrlsRef.current.clear();
    },
    [deleteUnusedImage],
  );

  const preview = (key: ImageKey) => {
    const edit = images[key];
    if (edit === undefined) return user[key] || null;
    return edit?.uri ?? null;
  };
  const banner = preview('bannerImage');
  const avatar = preview('profilePicture');

  const dirty =
    FIELDS.some(({ key }) => form[key].trim() !== (user[key] ?? '')) ||
    IMAGE_KEYS.some((key) => images[key] || (images[key] === null && !!user[key]));

  const pick = async (key: ImageKey, aspect: [number, number]) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect,
      quality: 0.6,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (imageSize(asset) > MAX_BYTES) {
      Alert.alert('Image too large', 'Choose an image under 4 MB.');
      return;
    }
    setImages((prev) => ({ ...prev, [key]: asset }));
  };

  const remove = (key: ImageKey) => setImages((prev) => ({ ...prev, [key]: null }));

  const upload = async (key: ImageKey, asset: ImagePicker.ImagePickerAsset) => {
    const keyId = assetKey(asset);
    const cached = uploadedRef.current[key];
    if (cached?.assetKey === keyId) return cached.url;

    const part = imagePart(asset);
    if (!part) throw new Error('Could not read the selected image');
    const body = new FormData();
    // Expo's fetch needs a Blob-like File, not React Native's { uri, name, type }
    body.append('image', part as Blob);
    const res = await api<{ url: string }>(ENDPOINTS.users.upload, {
      method: 'POST',
      body,
      timeoutMs: 45_000,
    });
    uploadedRef.current[key] = { assetKey: keyId, url: res.url };
    uncommittedUrlsRef.current.add(res.url);
    return res.url;
  };

  const save = async () => {
    setSaving(true);
    try {
      // Send only what changed.
      const changes: Record<string, string> = {};
      for (const { key } of FIELDS) {
        if (form[key].trim() !== (user[key] ?? '')) changes[key] = form[key].trim();
      }
      if (changes.firstName !== undefined && changes.firstName.length === 0) {
        Alert.alert('Could not save', 'First name cannot be empty.');
        return;
      }
      if (changes.username !== undefined && !USERNAME_RE.test(changes.username.toLowerCase())) {
        Alert.alert('Could not save', 'Username must be 3-40 letters, numbers, . _ + or -');
        return;
      }
      for (const key of IMAGE_KEYS) {
        const edit = images[key];
        if (edit) changes[key] = await upload(key, edit);
        else if (edit === null && user[key]) changes[key] = '';
      }
      await api(ENDPOINTS.users.updateProfile, {
        method: 'PUT',
        body: JSON.stringify(changes),
      });

      const committed = new Set(IMAGE_KEYS.map((key) => changes[key]).filter(Boolean));
      for (const url of uncommittedUrlsRef.current) {
        if (!committed.has(url)) deleteUnusedImage(url);
      }
      uncommittedUrlsRef.current.clear();
      uploadedRef.current = {};
      router.back();
    } catch (e) {
      if (__DEV__) console.warn('Profile save failed', e);
      Alert.alert('Could not save', e instanceof ApiError ? e.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityLabel="Go back"
          disabled={saving}
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full bg-card active:opacity-70"
        >
          <ArrowLeft size={20} color={colors.mutedForeground} />
        </Pressable>
        <Text className="text-2xl font-bold">Edit profile</Text>
      </View>

      <View>
        <Pressable
          accessibilityLabel="Change banner"
          disabled={saving}
          onPress={() => pick('bannerImage', [3, 1])}
          className="h-32 items-center justify-center overflow-hidden rounded-2xl bg-muted"
        >
          {banner && <Image source={{ uri: banner }} className="absolute h-full w-full" />}
          <View className="size-11 items-center justify-center rounded-full bg-black/55">
            <Camera size={20} color="#ffffff" />
          </View>
        </Pressable>

        <View className="-mt-12 items-center">
          <Pressable
            accessibilityLabel="Change profile photo"
            disabled={saving}
            onPress={() => pick('profilePicture', [1, 1])}
          >
            <View className="size-28 items-center justify-center overflow-hidden rounded-full border-4 border-background bg-card">
              {avatar ? (
                <Image source={{ uri: avatar }} className="h-full w-full" />
              ) : (
                <Text className="text-3xl font-bold text-muted-foreground">
                  {(form.firstName || form.username).charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View
              className="absolute bottom-0 right-0 size-9 items-center justify-center rounded-full border-4 border-background"
              style={{ backgroundColor: ACCENT }}
            >
              <Camera size={14} color={ON_ACCENT} />
            </View>
          </Pressable>
        </View>

        <View className="mt-3 flex-row flex-wrap justify-center gap-2">
          {avatar && (
            <RemoveButton
              label="Remove photo"
              disabled={saving}
              onPress={() => remove('profilePicture')}
            />
          )}
          {banner && (
            <RemoveButton
              label="Remove banner"
              disabled={saving}
              onPress={() => remove('bannerImage')}
            />
          )}
        </View>
      </View>

      {FIELDS.map(({ key, label, max }) => (
        <View key={key} className="gap-1.5">
          <View className="flex-row justify-between px-1">
            <Text className="text-sm font-medium text-muted-foreground">{label}</Text>
            {key === 'bio' && (
              <Text className="text-xs text-muted-foreground">
                {form.bio.length}/{max}
              </Text>
            )}
          </View>
          <TextInput
            value={form[key]}
            onChangeText={(text) => setForm((f) => ({ ...f, [key]: text }))}
            editable={!saving}
            maxLength={max}
            multiline={key === 'bio'}
            textAlignVertical={key === 'bio' ? 'top' : 'center'}
            autoCapitalize={key === 'username' ? 'none' : 'sentences'}
            autoCorrect={key !== 'username'}
            placeholder={label}
            placeholderTextColor={colors.mutedForeground}
            className={`rounded-2xl bg-card p-4 text-foreground ${key === 'bio' ? 'min-h-28' : ''}`}
          />
        </View>
      ))}

      <Pressable
        disabled={saving || !dirty}
        onPress={save}
        className="mt-2 h-14 items-center justify-center rounded-2xl active:opacity-80"
        style={{ backgroundColor: ACCENT, opacity: saving || dirty ? 1 : 0.5 }}
      >
        {saving ? (
          <ActivityIndicator color={ON_ACCENT} />
        ) : (
          <Text className="font-semibold" style={{ color: ON_ACCENT }}>
            Save changes
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}
