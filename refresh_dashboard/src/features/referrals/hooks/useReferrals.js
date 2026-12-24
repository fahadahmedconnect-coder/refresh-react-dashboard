import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { referralsApi } from '../services';

// Query keys factory
export const referralsKeys = {
  all: ['referrals'],
  lists: () => [...referralsKeys.all, 'list'],
  list: (filters) => [...referralsKeys.lists(), filters],
};

// Get all referrals
export function useReferrals(params = {}) {
  return useQuery({
    queryKey: referralsKeys.list(params),
    queryFn: () => referralsApi.getReferrals(params),
  });
}

// Confirm booking
export function useConfirmBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: referralsApi.confirmBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: referralsKeys.lists() });
    },
  });
}
