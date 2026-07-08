import { ActivityIndicator, Image } from 'react-native';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

type Props = { onPress: () => void; loading?: boolean };

export function GoogleButton({ onPress, loading }: Props) {
  return (
    <Button
      variant="outline"
      size="lg"
      onPress={onPress}
      disabled={loading}
      className="w-full flex-row gap-3"
    >
      {loading ? (
        <ActivityIndicator />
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
