import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { careApi } from '../services';

// Upload image
export function useUploadCareImage() {
  return useMutation({
    mutationFn: careApi.uploadImage,
  });
}

// Query keys factory
export const careCategoryKeys = {
  all: ['care-categories'],
  lists: () => [...careCategoryKeys.all, 'list'],
  list: (filters) => [...careCategoryKeys.lists(), filters],
  details: () => [...careCategoryKeys.all, 'detail'],
  detail: (id) => [...careCategoryKeys.details(), id],
};

// Get all care categories
export function useCareCategories(params = {}) {
  return useQuery({
    queryKey: careCategoryKeys.list(params),
    queryFn: () => careApi.getCategories(params),
  });
}

// Get single care category
export function useCareCategory(id) {
  return useQuery({
    queryKey: careCategoryKeys.detail(id),
    queryFn: () => careApi.getCategory(id),
    enabled: !!id,
  });
}

// Create care category
export function useCreateCareCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: careApi.createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careCategoryKeys.lists() });
    },
  });
}

// Update care category
export function useUpdateCareCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: careApi.updateCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careCategoryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: careCategoryKeys.details() });
    },
  });
}

// Delete care category
export function useDeleteCareCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: careApi.deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careCategoryKeys.lists() });
    },
  });
}
