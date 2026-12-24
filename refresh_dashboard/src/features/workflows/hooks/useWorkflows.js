import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workflowApi } from '../services/workflowApi';

// Query key factory
export const workflowKeys = {
  all: ['workflows'],
  lists: () => [...workflowKeys.all, 'list'],
  list: (filters) => [...workflowKeys.lists(), filters],
  details: () => [...workflowKeys.all, 'detail'],
  detail: (id) => [...workflowKeys.details(), id],
  stepTypes: () => [...workflowKeys.all, 'step-types'],
  executions: (id) => [...workflowKeys.all, 'executions', id],
};

// Get step types (triggers, actions, variables)
export function useStepTypes() {
  return useQuery({
    queryKey: workflowKeys.stepTypes(),
    queryFn: workflowApi.getStepTypes,
    staleTime: 10 * 60 * 1000, // Cache for 10 minutes
  });
}

// Get all workflows
export function useWorkflows(params = {}) {
  return useQuery({
    queryKey: workflowKeys.list(params),
    queryFn: () => workflowApi.getWorkflows(params),
  });
}

// Get single workflow
export function useWorkflow(id) {
  return useQuery({
    queryKey: workflowKeys.detail(id),
    queryFn: () => workflowApi.getWorkflow(id),
    enabled: !!id,
  });
}

// Get workflow executions
export function useWorkflowExecutions(id, params = {}) {
  return useQuery({
    queryKey: [...workflowKeys.executions(id), params],
    queryFn: () => workflowApi.getExecutions(id, params),
    enabled: !!id,
  });
}

// Create workflow
export function useCreateWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: workflowApi.createWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workflowKeys.lists() });
    },
  });
}

// Update workflow
export function useUpdateWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: workflowApi.updateWorkflow,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: workflowKeys.lists() });
      queryClient.invalidateQueries({ queryKey: workflowKeys.detail(variables.id) });
    },
  });
}

// Delete workflow
export function useDeleteWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: workflowApi.deleteWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workflowKeys.lists() });
    },
  });
}

// Toggle workflow status
export function useToggleWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: workflowApi.toggleWorkflow,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: workflowKeys.lists() });
      queryClient.invalidateQueries({ queryKey: workflowKeys.detail(id) });
    },
  });
}
