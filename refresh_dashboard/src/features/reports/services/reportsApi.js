import { apiClient } from '@/shared/services';

export const reportsApi = {
  // Get activity summary report
  getActivitySummary: async (params = {}) => {
    const { locationIds, startDate, endDate, ...rest } = params;
    const queryParams = { ...rest };

    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    if (startDate) queryParams.start_date = startDate;
    if (endDate) queryParams.end_date = endDate;

    const { data } = await apiClient.get('/admin/report/activities', { params: queryParams });
    return data;
  },

  // Get activities list (paginated)
  getActivitiesList: async (params = {}) => {
    const { locationIds, startDate, endDate, activityType, page = 1, limit = 10, ...rest } = params;
    const queryParams = { page, limit, ...rest };

    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    if (startDate) queryParams.start_date = startDate;
    if (endDate) queryParams.end_date = endDate;
    if (activityType) queryParams.activity_type = activityType;

    const { data } = await apiClient.get('/admin/report/activities/list', { params: queryParams });
    return data;
  },

  // Export activities to CSV
  exportActivities: async (params = {}) => {
    const { locationIds, startDate, endDate, activityType, exportType = 'details', ...rest } = params;
    const queryParams = { export_type: exportType, ...rest };

    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    if (startDate) queryParams.start_date = startDate;
    if (endDate) queryParams.end_date = endDate;
    if (activityType) queryParams.activity_type = activityType;

    const { data } = await apiClient.get('/admin/report/activities/export', {
      params: queryParams,
      responseType: 'blob',
    });
    return data;
  },

  // Get available activity types
  getActivityTypes: async () => {
    const { data } = await apiClient.get('/admin/report/activity-types');
    return data;
  },
};
