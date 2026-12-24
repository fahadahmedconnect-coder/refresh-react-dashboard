import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../services';

// Query keys factory
export const dashboardKeys = {
  all: ['dashboard'],
  data: (filters) => [...dashboardKeys.all, 'data', filters],
};

// Get dashboard data
export function useDashboard(params = {}) {
  const { locationIds = [] } = params;

  return useQuery({
    queryKey: dashboardKeys.data({ locationIds }),
    queryFn: () => dashboardApi.getDashboard({ locationIds }),
  });
}
