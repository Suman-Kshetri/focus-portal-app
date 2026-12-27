import { useCallback, useState } from 'react';
import { useQuery, type QueryKey } from '@tanstack/react-query';
import { ApiError } from '@/api/client';

/** useQuery in the shape DashboardLayout expects. */
export function useDashboardQuery<T>(queryKey: QueryKey, queryFn: () => Promise<T>) {
  const query = useQuery({ queryKey, queryFn });
  const { refetch } = query;
  // Only a pull shows the spinner; background refetches stay quiet.
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);
  const retry = useCallback(() => void refetch(), [refetch]);

  const { error } = query;
  return {
    data: query.data ?? null,
    loading: query.data === undefined && query.isFetching,
    refreshing,
    error: error ? (error instanceof ApiError ? error.message : 'Could not load the data.') : null,
    refresh,
    retry,
  };
}
