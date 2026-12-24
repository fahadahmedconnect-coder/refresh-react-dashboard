import { apiClient } from '@/shared/services';

export const settingsApi = {
  // Get admin profile
  getProfile: async () => {
    const { data } = await apiClient.get('/admin');
    return data;
  },

  // Update admin profile (FormData for image upload)
  updateProfile: async (profileData) => {
    const formData = new FormData();

    if (profileData.firstname) {
      formData.append('firstname', profileData.firstname);
    }
    if (profileData.lastname) {
      formData.append('lastname', profileData.lastname);
    }
    if (profileData.image_url instanceof File) {
      formData.append('image_url', profileData.image_url);
    }

    const { data } = await apiClient.patch('/admin', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },

  // Change password
  changePassword: async ({ current_password, new_password, confirm_password }) => {
    const { data } = await apiClient.post('/admin/change-password', {
      current_password,
      new_password,
      confirm_password,
    });
    return data;
  },

  // Get app settings
  getAppSettings: async () => {
    const { data } = await apiClient.get('/admin/setting');
    return data;
  },

  // Update app settings
  updateAppSettings: async (id, settingsData) => {
    const { data } = await apiClient.patch(`/admin/setting/${id}`, settingsData);
    return data;
  },
};
