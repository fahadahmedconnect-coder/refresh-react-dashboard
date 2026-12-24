import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { serviceApi } from '../services';

// Query keys factory
export const serviceKeys = {
  all: ['services'],
  lists: () => [...serviceKeys.all, 'list'],
  list: (filters) => [...serviceKeys.lists(), filters],
};

// Get all services
export function useServices(params = {}) {
  return useQuery({
    queryKey: serviceKeys.list(params),
    queryFn: () => serviceApi.getServices(params),
  });
}

// Create service
export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: serviceApi.createService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });
    },
  });
}

// Update service
export function useUpdateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: serviceApi.updateService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });
    },
  });
}

// Delete service
export function useDeleteService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: serviceApi.deleteService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });
    },
  });
}

// Upload image
export function useUploadImage() {
  return useMutation({
    mutationFn: serviceApi.uploadImage,
  });
}
