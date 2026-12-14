import { QueryClient, DefaultOptions } from '@tanstack/react-query';

const queryConfig: DefaultOptions = {
  queries: {
    refetchOnWindowFocus: false,
    retry: (failureCount, error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 1;
    },
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  },
};

export const queryClient = new QueryClient({ defaultOptions: queryConfig });

export const queryKeys = {
  auth: {
    user: ['auth', 'user'] as const,
  },
  members: {
    all: ['members'] as const,
  },
  expenses: {
    all: ['expenses'] as const,
    list: (filters: Record<string, unknown>) => ['expenses', 'list', filters] as const,
  },
  dashboard: {
    all: ['dashboard'] as const,
    summary: ['dashboard', 'summary'] as const,
  },
};

export async function invalidateFinanceQueries(client: QueryClient = queryClient) {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.members.all }),
    client.invalidateQueries({ queryKey: queryKeys.expenses.all }),
    client.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
  ]);
}
