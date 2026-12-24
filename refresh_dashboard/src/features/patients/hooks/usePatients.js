import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { patientsApi } from '../services';

// Query keys factory
export const patientsKeys = {
  all: ['patients'],
  lists: () => [...patientsKeys.all, 'list'],
  list: (filters) => [...patientsKeys.lists(), filters],
  details: () => [...patientsKeys.all, 'detail'],
  detail: (id) => [...patientsKeys.details(), id],
  search: (query) => [...patientsKeys.all, 'search', query],
};

// Get all patients
export function usePatients(params = {}) {
  return useQuery({
    queryKey: patientsKeys.list(params),
    queryFn: () => patientsApi.getPatients(params),
  });
}

// Global patient search (for header search bar)
export function usePatientSearch(search) {
  return useQuery({
    queryKey: patientsKeys.search(search),
    queryFn: () => patientsApi.searchPatients(search),
    enabled: search?.trim()?.length >= 2,
    staleTime: 1000 * 60, // Cache for 1 minute
  });
}

// Get single patient
export function usePatient(id) {
  return useQuery({
    queryKey: patientsKeys.detail(id),
    queryFn: () => patientsApi.getPatient(id),
    enabled: !!id,
  });
}

// Assign provider to patient
export function useAssignProvider() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patientsApi.assignProvider,
    onSuccess: (_, variables) => {
      // Invalidate patient detail (convert to string to match useParams) and list
      queryClient.invalidateQueries({ queryKey: patientsKeys.detail(String(variables.patient_id)) });
      queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
    },
  });
}

// Block patient
export function useBlockPatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patientsApi.blockPatient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
    },
  });
}

// Unblock patient
export function useUnblockPatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patientsApi.unblockPatient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
    },
  });
}

// Change patient password
export function useChangePatientPassword() {
  return useMutation({
    mutationFn: patientsApi.changePatientPassword,
  });
}
