import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { ArrowLeft, Camera, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { Text } from '@/components/ui/text';
import { useMe, type Me } from '@/hooks/useMe';
import { useThemeColors } from '@/lib/theme';

const ACCENT = '#ff6900';
const ON_ACCENT = '#0c0a09';
const DANGER = '#ef4444';
const MAX_BYTES = 4 * 1024 * 1024; // must match multer's limit on the server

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

function RemoveButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className="flex-row items-center gap-2 rounded-full bg-card px-4 py-2 active:opacity-70"
    >
      <Trash2 size={14} color={DANGER} />
      <Text className="text-sm font-medium" style={{ color: DANGER }}>
        {label}
      </Text>
    </Pressable>
  );
}

function EditForm({ user }: { user: Me }) {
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
    if (new File(asset.uri).size > MAX_BYTES) {
      Alert.alert('Image too large', 'Choose an image under 4 MB.');
      return;
    }
    setImages((prev) => ({ ...prev, [key]: asset }));
  };

  const remove = (key: ImageKey) => setImages((prev) => ({ ...prev, [key]: null }));

  const upload = async (asset: ImagePicker.ImagePickerAsset) => {
    const body = new FormData();
    // Expo's fetch needs a Blob-like File, not React Native's { uri, name, type }
    body.append('image', new File(asset.uri) as unknown as Blob);
    const res = await api<{ url: string }>(ENDPOINTS.users.upload, {
      method: 'POST',
      body,
      timeoutMs: 45_000,
    });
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
      for (const key of IMAGE_KEYS) {
        const edit = images[key];
        if (edit) changes[key] = await upload(edit);
        else if (edit === null && user[key]) changes[key] = '';
      }
      await api(ENDPOINTS.users.updateProfile, {
        method: 'PUT',
        body: JSON.stringify(changes),
      });
      router.back();
    } catch (e) {
      if (__DEV__) console.warn('Profile save failed', e);
      Alert.alert('Could not save', e instanceof ApiError ? e.message : 'Please try again.');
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

export default function EditProfileScreen() {
  const { data: user, error, retry } = useMe();
  const colors = useThemeColors();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        {user ? (
          <EditForm user={user} />
        ) : error ? (
          <Pressable onPress={retry} className="flex-1 items-center justify-center">
            <Text>{error} Tap to retry.</Text>
          </Pressable>
        ) : (
          <ActivityIndicator className="flex-1" color={colors.primary} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
