import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pointTierApi } from '../services';

// Query keys factory
export const pointTierKeys = {
  all: ['point-tiers'],
  lists: () => [...pointTierKeys.all, 'list'],
  list: (filters) => [...pointTierKeys.lists(), filters],
};

// Get all point tiers
export function usePointTiers(params = {}) {
  return useQuery({
    queryKey: pointTierKeys.list(params),
    queryFn: () => pointTierApi.getPointTiers(params),
  });
}

// Create point tier
export function useCreatePointTier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pointTierApi.createPointTier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pointTierKeys.lists() });
    },
  });
}

// Update point tier
export function useUpdatePointTier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pointTierApi.updatePointTier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pointTierKeys.lists() });
    },
  });
}

// Delete point tier
export function useDeletePointTier() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pointTierApi.deletePointTier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pointTierKeys.lists() });
    },
  });
}

// Upload image
export function useUploadImage() {
  return useMutation({
    mutationFn: pointTierApi.uploadImage,
  });
}
