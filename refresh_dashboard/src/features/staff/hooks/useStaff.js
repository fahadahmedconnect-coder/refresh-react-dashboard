import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { staffApi } from '../services';

// Query keys factory
export const staffKeys = {
  all: ['staff'],
  lists: () => [...staffKeys.all, 'list'],
  list: (filters) => [...staffKeys.lists(), filters],
};

// Get all staff
export function useStaff(params = {}) {
  return useQuery({
    queryKey: staffKeys.list(params),
    queryFn: () => staffApi.getStaff(params),
  });
}

// Create staff
export function useCreateStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: staffApi.createStaff,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.lists() });
    },
  });
}

// Block user
export function useBlockStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: staffApi.blockUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.lists() });
    },
  });
}

// Unblock user
export function useUnblockStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: staffApi.unblockUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.lists() });
    },
  });
}

// Change user password
export function useChangeStaffPassword() {
  return useMutation({
    mutationFn: staffApi.changeUserPassword,
  });
}

// Delete staff
export function useDeleteStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: staffApi.deleteStaff,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.lists() });
    },
  });
}
