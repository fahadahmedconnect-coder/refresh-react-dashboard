import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { redeemApi } from '../services';

// Query keys factory
export const redeemKeys = {
  all: ['redeem-requests'],
  lists: () => [...redeemKeys.all, 'list'],
  list: (filters) => [...redeemKeys.lists(), filters],
};

// Get all redeem requests
export function useRedeemRequests(params = {}) {
  return useQuery({
    queryKey: redeemKeys.list(params),
    queryFn: () => redeemApi.getRedeemRequests(params),
  });
}

// Update redeem request status
export function useUpdateRedeemRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: redeemApi.updateRedeemRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: redeemKeys.lists() });
    },
  });
}
