import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pharmetikaProductApi } from '../services';

// Query keys factory
export const pharmetikaProductKeys = {
  all: ['pharmetika-products'],
  lists: () => [...pharmetikaProductKeys.all, 'list'],
  list: (filters) => [...pharmetikaProductKeys.lists(), filters],
  details: () => [...pharmetikaProductKeys.all, 'detail'],
  detail: (id) => [...pharmetikaProductKeys.details(), id],
};

// Get all Pharmetika products
export function usePharmetikaProducts(params = {}) {
  return useQuery({
    queryKey: pharmetikaProductKeys.list(params),
    queryFn: () => pharmetikaProductApi.getProducts(params),
  });
}

// Get single Pharmetika product
export function usePharmetikaProduct(id) {
  return useQuery({
    queryKey: pharmetikaProductKeys.detail(id),
    queryFn: () => pharmetikaProductApi.getProduct(id),
    enabled: !!id,
  });
}

// Create Pharmetika product
export function useCreatePharmetikaProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pharmetikaProductApi.createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pharmetikaProductKeys.lists() });
    },
  });
}

// Update Pharmetika product
export function useUpdatePharmetikaProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pharmetikaProductApi.updateProduct,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: pharmetikaProductKeys.lists() });
      queryClient.invalidateQueries({ queryKey: pharmetikaProductKeys.detail(variables.id) });
    },
  });
}

// Delete Pharmetika product
export function useDeletePharmetikaProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pharmetikaProductApi.deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pharmetikaProductKeys.lists() });
    },
  });
}

// Sync formulary from Pharmetika
export function useSyncPharmetikaFormulary() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pharmetikaProductApi.syncFormulary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pharmetikaProductKeys.lists() });
    },
  });
}
