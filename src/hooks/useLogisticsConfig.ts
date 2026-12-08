import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { LogisticsConfig } from '../types';

export function useLogisticsConfig() {
  return useQuery<LogisticsConfig>({
    queryKey: ['logistics-config'],
    queryFn: async () => {
      const res = await apiClient.get('/logistics/config');
      return res.data.data;
    },
    staleTime: 30_000,
  });
}

