import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { medicationApi } from '../services';

// Query keys factory
export const medicationKeys = {
  all: ['medications'],
  lists: () => [...medicationKeys.all, 'list'],
  list: (filters) => [...medicationKeys.lists(), filters],
};

// Get all medications (or single by ID)
export function useMedications(params = {}) {
  return useQuery({
    queryKey: medicationKeys.list(params),
    queryFn: () => medicationApi.getMedications(params),
  });
}

// Create medication
export function useCreateMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationApi.createMedication,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationKeys.lists() });
    },
  });
}

// Update medication
export function useUpdateMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationApi.updateMedication,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationKeys.lists() });
    },
  });
}

// Delete medication
export function useDeleteMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationApi.deleteMedication,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationKeys.lists() });
    },
  });
}

// Upload image
export function useUploadImage() {
  return useMutation({
    mutationFn: medicationApi.uploadImage,
  });
}

// Sync formulary from Pharmetika
export function useSyncFormulary() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationApi.syncFormulary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationKeys.lists() });
    },
  });
}
