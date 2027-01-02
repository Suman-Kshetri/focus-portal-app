import { useQuery } from '@tanstack/react-query';
import { Platform } from 'react-native';
import { getPendingUpdates } from '@/lib/appUpdate';

/** Shared by the Settings row and the Updates screen, so both show the same result. */
export function useAppUpdates() {
  return useQuery({
    queryKey: ['app-updates'],
    queryFn: getPendingUpdates,
    enabled: Platform.OS === 'android',
    staleTime: 10 * 60_000, // GitHub allows only 60 anonymous requests an hour per IP
    retry: false,
  });
}
