import { useCallback, useRef, useState } from 'react';
import { useAuth } from '@/providers/AuthProvider';

export function useGoogleSignIn() {
  const { signIn: authSignIn } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false); // guards against double taps

  const signIn = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setError(null);
    try {
      await authSignIn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Google sign-in failed. Please try again.');
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [authSignIn]);

  return { signIn, loading, error };
}
