import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supportApi } from '../services';

// Query keys factory
export const supportKeys = {
  all: ['support'],
  lists: () => [...supportKeys.all, 'list'],
  list: (filters) => [...supportKeys.lists(), filters],
  details: () => [...supportKeys.all, 'detail'],
  detail: (id) => [...supportKeys.details(), id],
};

// Get all support queries
export function useSupportQueries(params = {}) {
  return useQuery({
    queryKey: supportKeys.list(params),
    queryFn: () => supportApi.getSupportQueries(params),
  });
}

// Update support query status
export function useUpdateSupportQuery() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: supportApi.updateSupportQuery,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: supportKeys.lists() });
    },
  });
}

// Delete support query
export function useDeleteSupportQuery() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: supportApi.deleteSupportQuery,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: supportKeys.lists() });
    },
  });
}
