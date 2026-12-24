import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rewardApi } from '../services';

// Query keys factory
export const rewardKeys = {
  all: ['rewards'],
  lists: () => [...rewardKeys.all, 'list'],
  list: (filters) => [...rewardKeys.lists(), filters],
};

// Get all rewards
export function useRewards(params = {}) {
  return useQuery({
    queryKey: rewardKeys.list(params),
    queryFn: () => rewardApi.getRewards(params),
  });
}

// Create reward
export function useCreateReward() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rewardApi.createReward,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rewardKeys.lists() });
    },
  });
}

// Update reward
export function useUpdateReward() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rewardApi.updateReward,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rewardKeys.lists() });
    },
  });
}

// Delete reward
export function useDeleteReward() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rewardApi.deleteReward,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rewardKeys.lists() });
    },
  });
}
