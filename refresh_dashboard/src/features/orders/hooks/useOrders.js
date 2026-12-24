import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderApi } from '../services';

// Query keys factory
export const orderKeys = {
  all: ['orders'],
  lists: () => [...orderKeys.all, 'list'],
  list: (filters) => [...orderKeys.lists(), filters],
  details: () => [...orderKeys.all, 'detail'],
  detail: (id) => [...orderKeys.details(), id],
  shippingMethods: (medicationIds) => [...orderKeys.all, 'shipping-methods', medicationIds],
};

// Get all orders
export function useOrders(params = {}) {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => orderApi.getOrders(params),
  });
}

// Get single order
export function useOrder(id) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => orderApi.getOrder(id),
    enabled: !!id,
  });
}

// Get shipping methods
export function useShippingMethods(medicationIds = []) {
  return useQuery({
    queryKey: orderKeys.shippingMethods(medicationIds),
    queryFn: () => orderApi.getShippingMethods(medicationIds),
  });
}

// Create order
export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: orderApi.createOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });
}

// Update order
export function useUpdateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: orderApi.updateOrder,
    onSuccess: (response, variables) => {
      // Update cache immediately with response data for real-time UI update
      if (response?.data) {
        queryClient.setQueryData(orderKeys.detail(variables.id), response);
        queryClient.setQueryData(orderKeys.detail(String(variables.id)), response);
      }
      // Also invalidate to ensure fresh data
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });
}

// Delete order
export function useDeleteOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: orderApi.deleteOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });
}

// Sync shipping methods from Pharmetika
export function useSyncShippingMethods() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: orderApi.syncShippingMethods,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.shippingMethods([]) });
    },
  });
}
