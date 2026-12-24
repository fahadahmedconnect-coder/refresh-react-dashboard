import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { careApi } from '../services';

// Query keys factory
export const careGuideKeys = {
  all: ['care-guides'],
  lists: () => [...careGuideKeys.all, 'list'],
  list: (filters) => [...careGuideKeys.lists(), filters],
  details: () => [...careGuideKeys.all, 'detail'],
  detail: (id) => [...careGuideKeys.details(), id],
};

// Get all care guides
export function useCareGuides(params = {}) {
  return useQuery({
    queryKey: careGuideKeys.list(params),
    queryFn: () => careApi.getGuides(params),
  });
}

// Get single care guide
export function useCareGuide(id) {
  return useQuery({
    queryKey: careGuideKeys.detail(id),
    queryFn: () => careApi.getGuide(id),
    enabled: !!id,
  });
}

// Create care guide
export function useCreateCareGuide() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: careApi.createGuide,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careGuideKeys.lists() });
    },
  });
}

// Update care guide
export function useUpdateCareGuide() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: careApi.updateGuide,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careGuideKeys.lists() });
      queryClient.invalidateQueries({ queryKey: careGuideKeys.details() });
    },
  });
}

// Delete care guide
export function useDeleteCareGuide() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: careApi.deleteGuide,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careGuideKeys.lists() });
    },
  });
}
