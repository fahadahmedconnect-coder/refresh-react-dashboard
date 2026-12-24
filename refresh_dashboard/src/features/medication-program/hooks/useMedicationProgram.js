import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { medicationProgramApi } from '../services';

// Query keys factory
export const medicationProgramKeys = {
  all: ['medication-program'],
  lists: () => [...medicationProgramKeys.all, 'list'],
  list: (filters) => [...medicationProgramKeys.lists(), filters],
  details: () => [...medicationProgramKeys.all, 'detail'],
  detail: (id) => [...medicationProgramKeys.details(), id],
};

// Get all medication programs
export function useMedicationPrograms(params = {}) {
  return useQuery({
    queryKey: medicationProgramKeys.list(params),
    queryFn: () => medicationProgramApi.getMedicationPrograms(params),
  });
}

// Update medication program status
export function useUpdateMedicationProgram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationProgramApi.updateMedicationProgram,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationProgramKeys.lists() });
    },
  });
}
