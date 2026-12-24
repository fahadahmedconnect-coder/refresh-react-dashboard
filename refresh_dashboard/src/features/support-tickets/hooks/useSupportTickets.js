import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supportTicketsApi } from '../services';

// Query keys factory
export const supportTicketsKeys = {
  all: ['support-tickets'],
  lists: () => [...supportTicketsKeys.all, 'list'],
  list: (filters) => [...supportTicketsKeys.lists(), filters],
  details: () => [...supportTicketsKeys.all, 'detail'],
  detail: (id) => [...supportTicketsKeys.details(), id],
};

// Get all support tickets
export function useSupportTickets(params = {}) {
  return useQuery({
    queryKey: supportTicketsKeys.list(params),
    queryFn: () => supportTicketsApi.getSupportTickets(params),
  });
}

// Get single support ticket (includes chat history)
export function useSupportTicket(id) {
  return useQuery({
    queryKey: supportTicketsKeys.detail(id),
    queryFn: () => supportTicketsApi.getSupportTicket(id),
    enabled: !!id,
  });
}

// Update support ticket
export function useUpdateSupportTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: supportTicketsApi.updateSupportTicket,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: supportTicketsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: supportTicketsKeys.detail(variables.id) });
    },
  });
}
