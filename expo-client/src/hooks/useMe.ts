import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

export type Me = {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  profilePicture: string;
  bannerImage: string;
  bio: string;
  location: string;
  followersCount: number;
  followingCount: number;
  createdAt: string;
  role: 'user' | 'admin';
};

const TIMEOUT_MS = 45_000;

export const meKey = ['me'] as const;

export function useMe() {
  const api = useApi();
  const { data, error, isPending, refetch } = useQuery({
    queryKey: meKey,
    queryFn: () => api<Me>(ENDPOINTS.users.me, { timeoutMs: TIMEOUT_MS }),
  });
  // Only user-triggered reloads drive the pull-to-refresh spinner
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);
  const retry = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    data: data ?? null,
    loading: isPending,
    refreshing,
    error: error ? (error instanceof ApiError ? error.message : 'Could not load the data.') : null,
    refresh,
    retry,
  };
}
