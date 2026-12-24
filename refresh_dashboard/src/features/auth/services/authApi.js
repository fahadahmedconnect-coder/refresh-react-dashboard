import { apiClient } from '@/shared/services';

export const authApi = {
  login: async (credentials) => {
    const { data } = await apiClient.post('/admin/login', {
      email: credentials.email,
      password: credentials.password,
      device_type: 'web',
      device_token: '123',
    });
    return data;
  },

  forgotPassword: async (email) => {
    const { data } = await apiClient.post('/admin/forgot-password', { email });
    return data;
  },

  logout: async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};
