import { useQuery } from '@tanstack/react-query';
import { axios } from '@/lib/axios';
import { queryKeys } from '@/lib/react-query';
import { DashboardSummaryResponse } from '../types';

export const fetchDashboardSummary = (): Promise<DashboardSummaryResponse> => {
  return axios.get('/dashboard');
};

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: fetchDashboardSummary,
  });
}
