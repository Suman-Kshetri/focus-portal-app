import { useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { useAsyncData } from '@/hooks/useAsyncData';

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

export function useMe() {
  const api = useApi();
  return useAsyncData<Me>(() => api<Me>(ENDPOINTS.users.me, { timeoutMs: TIMEOUT_MS }));
}
