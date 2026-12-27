import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { ArrowLeft, Camera } from 'lucide-react-native';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { Text } from '@/components/ui/text';
import { meKey, type Me } from '@/hooks/useMe';
import { prepareQuestionImage as prepareImage } from '@/lib/qaImage';
import { useThemeColors } from '@/lib/theme';
import { RemoveButton } from './RemoveButton';

const ACCENT = '#ff6900';
const ON_ACCENT = '#0c0a09';
const USERNAME_RE = /^[a-z0-9._+-]{3,40}$/;

const FIELDS = [
  { key: 'firstName', label: 'First name', max: 50 },
  { key: 'lastName', label: 'Last name', max: 50 },
  { key: 'username', label: 'Username', max: 40 },
  { key: 'bio', label: 'Bio', max: 150 },
  { key: 'location', label: 'Location', max: 100 },
] as const;
type Field = (typeof FIELDS)[number];
type FieldKey = Field['key'];
type Form = Record<FieldKey, string>;

const IMAGE_KEYS = ['profilePicture', 'bannerImage'] as const;
type ImageKey = (typeof IMAGE_KEYS)[number];
// undefined = unchanged, null = remove, asset = replace
type ImageEdits = Partial<Record<ImageKey, ImagePicker.ImagePickerAsset | null>>;
type UploadedImage = { uri: string; url: string };

/** Only the text fields that differ from the saved profile, normalised like the server does. */
function changedFields(form: Form, user: Me) {
  const changes: Record<string, string> = {};
  for (const { key } of FIELDS) {
    const value = key === 'username' ? form[key].trim().toLowerCase() : form[key].trim();
    if (value !== (user[key] ?? '')) changes[key] = value;
  }
  return changes;
}

type ProfileFieldProps = {
  field: Field;
  value: string;
  editable: boolean;
  placeholderColor: string;
  onChange: (key: FieldKey, text: string) => void;
};

// Memoised so that typing in one input does not re-render the others
const ProfileField = memo(function ProfileField({
  field: { key, label, max },
  value,
  editable,
  placeholderColor,
  onChange,
}: ProfileFieldProps) {
  const isBio = key === 'bio';
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between px-1">
        <Text className="text-sm font-medium text-muted-foreground">{label}</Text>
        {isBio && (
          <Text className="text-xs text-muted-foreground">
            {value.length}/{max}
          </Text>
        )}
      </View>
      <TextInput
        value={value}
        onChangeText={(text) => onChange(key, text)}
        editable={editable}
        maxLength={max}
        multiline={isBio}
        textAlignVertical={isBio ? 'top' : 'center'}
        autoCapitalize={key === 'username' ? 'none' : 'sentences'}
        autoCorrect={key !== 'username'}
        placeholder={label}
        placeholderTextColor={placeholderColor}
        className={`rounded-2xl bg-card p-4 text-foreground ${isBio ? 'min-h-28' : ''}`}
      />
    </View>
  );
});

export function EditProfileForm({ user }: { user: Me }) {
  const api = useApi();
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const savingRef = useRef(false);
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
      // A save in flight may be about to use these images
      if (savingRef.current) return;
      for (const url of uncommittedUrlsRef.current) deleteUnusedImage(url);
      uncommittedUrlsRef.current.clear();
    },
    [deleteUnusedImage],
  );

  const setField = useCallback(
    (key: FieldKey, text: string) => setForm((f) => ({ ...f, [key]: text })),
    [],
  );

  const preview = (key: ImageKey) => {
    const edit = images[key];
    if (edit === undefined) return user[key] || null;
    return edit?.uri ?? null;
  };
  const banner = preview('bannerImage');
  const avatar = preview('profilePicture');

  const changes = changedFields(form, user);
  const dirty =
    Object.keys(changes).length > 0 ||
    IMAGE_KEYS.some((key) => images[key] || (images[key] === null && !!user[key]));

  const pick = async (key: ImageKey, aspect: [number, number]) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect,
      quality: 0.6,
    });
    if (result.canceled) return;
    setImages((prev) => ({ ...prev, [key]: result.assets[0] }));
  };

  const remove = (key: ImageKey) => setImages((prev) => ({ ...prev, [key]: null }));

  const upload = async (key: ImageKey, asset: ImagePicker.ImagePickerAsset) => {
    const cached = uploadedRef.current[key];
    if (cached?.uri === asset.uri) return cached.url;

    const body = new FormData();
    // Large photos are resized and compressed to under 1 MB before sending
    body.append('image', (await prepareImage(asset)) as Blob);
    const res = await api<{ url: string }>(ENDPOINTS.users.upload, {
      method: 'POST',
      body,
      timeoutMs: 45_000,
    });
    uploadedRef.current[key] = { uri: asset.uri, url: res.url };
    uncommittedUrlsRef.current.add(res.url);
    return res.url;
  };

  const updateProfile = useMutation({
    mutationFn: async (fields: Record<string, string>) => {
      const payload = { ...fields };
      // Upload both at once. Wait for both to settle so a finished upload is
      // always tracked, even when the other one fails.
      const results = await Promise.allSettled(
        IMAGE_KEYS.map(async (key) => {
          const edit = images[key];
          if (edit) payload[key] = await upload(key, edit);
          else if (edit === null && user[key]) payload[key] = '';
        }),
      );
      const failed = results.find((r) => r.status === 'rejected');
      if (failed) throw failed.reason;
      await api(ENDPOINTS.users.updateProfile, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      const committed = new Set(IMAGE_KEYS.map((key) => payload[key]).filter(Boolean));
      for (const url of uncommittedUrlsRef.current) {
        if (!committed.has(url)) deleteUnusedImage(url);
      }
      uncommittedUrlsRef.current.clear();
      uploadedRef.current = {};
    },
    // Refetch instead of writing the response into the cache: a late response
    // after sign-out must not put this user's data back.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKey }),
    onError: (e) => {
      if (__DEV__) console.warn('Profile save failed', e);
      // Image preparation errors carry a message the user can act on
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Please try again.');
    },
    onSettled: () => {
      savingRef.current = false;
    },
  });
  const saving = updateProfile.isPending;

  const save = () => {
    if (changes.firstName !== undefined && changes.firstName.length === 0) {
      Alert.alert('Could not save', 'First name cannot be empty.');
      return;
    }
    if (changes.username !== undefined && !USERNAME_RE.test(changes.username)) {
      Alert.alert('Could not save', 'Username must be 3-40 letters, numbers, . _ + or -');
      return;
    }
    savingRef.current = true;
    // Skipped if the screen is already closed, so we never pop an extra screen
    updateProfile.mutate(changes, { onSuccess: () => router.back() });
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

      {FIELDS.map((field) => (
        <ProfileField
          key={field.key}
          field={field}
          value={form[field.key]}
          editable={!saving}
          placeholderColor={colors.mutedForeground}
          onChange={setField}
        />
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
