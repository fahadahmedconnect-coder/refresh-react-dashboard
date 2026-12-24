import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { badgeApi } from '../services';

// Query keys factory
export const badgeKeys = {
  all: ['badges'],
  lists: () => [...badgeKeys.all, 'list'],
  list: (filters) => [...badgeKeys.lists(), filters],
  details: () => [...badgeKeys.all, 'detail'],
  detail: (id) => [...badgeKeys.details(), id],
};

// Get all badges
export function useBadges(params = {}) {
  return useQuery({
    queryKey: badgeKeys.list(params),
    queryFn: () => badgeApi.getBadges(params),
  });
}

// Get single badge
export function useBadge(id) {
  return useQuery({
    queryKey: badgeKeys.detail(id),
    queryFn: () => badgeApi.getBadge(id),
    enabled: !!id,
  });
}

// Create badge
export function useCreateBadge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: badgeApi.createBadge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: badgeKeys.lists() });
    },
  });
}

// Update badge
export function useUpdateBadge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: badgeApi.updateBadge,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: badgeKeys.lists() });
      queryClient.invalidateQueries({ queryKey: badgeKeys.detail(variables.id) });
    },
  });
}

// Delete badge
export function useDeleteBadge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: badgeApi.deleteBadge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: badgeKeys.lists() });
    },
  });
}
