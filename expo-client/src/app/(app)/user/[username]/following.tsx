import { useLocalSearchParams } from 'expo-router';
import { ConnectionsScreen } from '@/components/profile/ConnectionsScreen';

export default function FollowingScreen() {
  const params = useLocalSearchParams<{ username?: string | string[] }>();
  const username = Array.isArray(params.username) ? params.username[0] : params.username;
  if (!username) return null;
  return <ConnectionsScreen username={username} type="following" />;
}
