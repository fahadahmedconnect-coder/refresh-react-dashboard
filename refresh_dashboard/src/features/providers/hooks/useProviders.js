import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../services';

// Query keys factory
export const providerKeys = {
  all: ['providers'],
  lists: () => [...providerKeys.all, 'list'],
  list: (filters) => [...providerKeys.lists(), filters],
};

// Get all providers
export function useProviders(params = {}) {
  return useQuery({
    queryKey: providerKeys.list(params),
    queryFn: () => providerApi.getProviders(params),
  });
}

// Create provider
export function useCreateProvider() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: providerApi.createProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: providerKeys.lists() });
    },
  });
}

// Update provider
export function useUpdateProvider() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: providerApi.updateProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: providerKeys.lists() });
    },
  });
}

// Block user
export function useBlockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: providerApi.blockUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: providerKeys.lists() });
    },
  });
}

// Unblock user
export function useUnblockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: providerApi.unblockUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: providerKeys.lists() });
    },
  });
}

// Change user password
export function useChangeUserPassword() {
  return useMutation({
    mutationFn: providerApi.changeUserPassword,
  });
}

// Delete provider
export function useDeleteProvider() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: providerApi.deleteProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: providerKeys.lists() });
    },
  });
}
