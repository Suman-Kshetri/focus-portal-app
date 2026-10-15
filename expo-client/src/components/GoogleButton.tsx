import { ActivityIndicator, Image } from 'react-native';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/lib/theme';

type Props = { onPress: () => void; loading?: boolean };

export function GoogleButton({ onPress, loading }: Props) {
  const colors = useThemeColors();
  return (
    <Button
      variant="outline"
      size="lg"
      onPress={onPress}
      disabled={loading}
      className="w-full flex-row gap-3"
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Image
          source={require('../../assets/images/google.png')}
          className="size-5"
          resizeMode="contain"
        />
      )}
      <Text>Continue with Google</Text>
    </Button>
  );
}
