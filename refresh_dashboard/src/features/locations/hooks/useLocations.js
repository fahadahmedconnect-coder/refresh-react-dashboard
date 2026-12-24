import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { locationsApi } from '../services';

// Query keys factory
export const locationsKeys = {
  all: ['locations'],
  lists: () => [...locationsKeys.all, 'list'],
  list: (filters) => [...locationsKeys.lists(), filters],
};

// Get all locations
export function useLocations(params = {}) {
  return useQuery({
    queryKey: locationsKeys.list(params),
    queryFn: () => locationsApi.getLocations(params),
  });
}

// Create location
export function useCreateLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: locationsApi.createLocation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: locationsKeys.lists() });
    },
  });
}

// Update location
export function useUpdateLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: locationsApi.updateLocation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: locationsKeys.lists() });
    },
  });
}

// Delete location
export function useDeleteLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: locationsApi.deleteLocation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: locationsKeys.lists() });
    },
  });
}
