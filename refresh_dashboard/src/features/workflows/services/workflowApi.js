import { apiClient } from '@/shared/services';

export const workflowApi = {
  // Get step types configuration (triggers, actions, delays, variables)
  getStepTypes: async () => {
    const { data } = await apiClient.get('/admin/workflow/step-types');
    return data;
  },

  // Get trigger types
  getTriggerTypes: async () => {
    const { data } = await apiClient.get('/admin/workflow/trigger-types');
    return data;
  },

  // Get action types
  getActionTypes: async () => {
    const { data } = await apiClient.get('/admin/workflow/action-types');
    return data;
  },

  // Get all workflows
  getWorkflows: async (params = {}) => {
    const { data } = await apiClient.get('/admin/workflow', { params });
    return data;
  },

  // Get single workflow
  getWorkflow: async (id) => {
    const { data } = await apiClient.get(`/admin/workflow/${id}`);
    return data;
  },

  // Create workflow
  createWorkflow: async (workflowData) => {
    const { data } = await apiClient.post('/admin/workflow', workflowData);
    return data;
  },

  // Update workflow
  updateWorkflow: async ({ id, ...workflowData }) => {
    const { data } = await apiClient.patch(`/admin/workflow/${id}`, workflowData);
    return data;
  },

  // Delete workflow
  deleteWorkflow: async (id) => {
    const { data } = await apiClient.delete(`/admin/workflow/${id}`);
    return data;
  },

  // Toggle workflow active status
  toggleWorkflow: async (id) => {
    const { data } = await apiClient.post(`/admin/workflow/${id}/toggle`);
    return data;
  },

  // Get workflow executions
  getExecutions: async (id, params = {}) => {
    const { data } = await apiClient.get(`/admin/workflow/${id}/executions`, { params });
    return data;
  },
};
