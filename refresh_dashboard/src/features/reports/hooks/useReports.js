import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../services';

// Query keys factory
export const reportsKeys = {
  all: ['reports'],
  summary: () => [...reportsKeys.all, 'summary'],
  summaryWithFilters: (filters) => [...reportsKeys.summary(), filters],
  lists: () => [...reportsKeys.all, 'list'],
  list: (filters) => [...reportsKeys.lists(), filters],
  activityTypes: () => [...reportsKeys.all, 'activityTypes'],
};

// Get activity summary
export function useActivitySummary(params = {}) {
  return useQuery({
    queryKey: reportsKeys.summaryWithFilters(params),
    queryFn: () => reportsApi.getActivitySummary(params),
  });
}

// Get activities list
export function useActivitiesList(params = {}) {
  return useQuery({
    queryKey: reportsKeys.list(params),
    queryFn: () => reportsApi.getActivitiesList(params),
  });
}

// Get activity types
export function useActivityTypes() {
  return useQuery({
    queryKey: reportsKeys.activityTypes(),
    queryFn: () => reportsApi.getActivityTypes(),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}
