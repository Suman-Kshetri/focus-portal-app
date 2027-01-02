import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { ApiError, SessionChangedError } from '@/lib/session';

/** One retry for network and server errors. Never for 4xx, timeouts or a changed session. */
function shouldRetry(failureCount: number, error: Error) {
  if (error instanceof SessionChangedError) return false;
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) return false;
    // Already waited the full timeout once
    if (error.message === 'Request timed out') return false;
  }
  return failureCount < 1;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, gcTime: 5 * 60_000, retry: shouldRetry },
    mutations: { retry: false },
  },
});

// React Native has no window focus events, so report app foreground/background instead
if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener('change', (state) => {
      setFocused(state === 'active');
    });
    return () => subscription.remove();
  });
}
