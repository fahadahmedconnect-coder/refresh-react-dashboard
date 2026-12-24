import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { consentApi } from '../services';

// Query keys factory
export const consentKeys = {
  all: ['consent'],
  lists: () => [...consentKeys.all, 'list'],
  list: (filters) => [...consentKeys.lists(), filters],
  details: () => [...consentKeys.all, 'detail'],
  detail: (id) => [...consentKeys.details(), id],
};

// Get all consent submissions
export function useConsentSubmissions(params = {}) {
  return useQuery({
    queryKey: consentKeys.list(params),
    queryFn: () => consentApi.getConsentSubmissions(params),
  });
}

// Approve consent submission
export function useApproveSubmission() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: consentApi.approveSubmission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: consentKeys.lists() });
    },
  });
}

// Reject consent submission
export function useRejectSubmission() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: consentApi.rejectSubmission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: consentKeys.lists() });
    },
  });
}
