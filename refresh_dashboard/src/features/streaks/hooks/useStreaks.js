import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { streakApi } from '../services';

// Query keys factory
export const streakKeys = {
  all: ['streaks'],
  lists: () => [...streakKeys.all, 'list'],
  list: (filters) => [...streakKeys.lists(), filters],
  details: () => [...streakKeys.all, 'detail'],
  detail: (id) => [...streakKeys.details(), id],
  userStreaks: () => [...streakKeys.all, 'user-streaks'],
  userStreakList: (filters) => [...streakKeys.userStreaks(), filters],
};

// Get all streaks
export function useStreaks(params = {}) {
  return useQuery({
    queryKey: streakKeys.list(params),
    queryFn: () => streakApi.getStreaks(params),
  });
}

// Get single streak
export function useStreak(id) {
  return useQuery({
    queryKey: streakKeys.detail(id),
    queryFn: () => streakApi.getStreak(id),
    enabled: !!id,
  });
}

// Create streak
export function useCreateStreak() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: streakApi.createStreak,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: streakKeys.lists() });
    },
  });
}

// Update streak
export function useUpdateStreak() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: streakApi.updateStreak,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: streakKeys.lists() });
      queryClient.invalidateQueries({ queryKey: streakKeys.detail(variables.id) });
    },
  });
}

// Delete streak
export function useDeleteStreak() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: streakApi.deleteStreak,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: streakKeys.lists() });
    },
  });
}

// Get user streaks (progress tracking)
export function useUserStreaks(params = {}) {
  return useQuery({
    queryKey: streakKeys.userStreakList(params),
    queryFn: () => streakApi.getUserStreaks(params),
  });
}
