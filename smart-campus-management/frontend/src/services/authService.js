import api from './api';

export const authService = {
  // Login user
  login: async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    if (!data?.token || !data?.user) {
      throw new Error(data?.message || 'The server returned an invalid login response.');
    }

    localStorage.setItem('smart_campus_token', data.token);
    localStorage.setItem('smart_campus_user', JSON.stringify(data.user));
    return data;
  },

  // Register Student or Faculty
  register: async (userData) => {
    return await api.post('/auth/register', userData);
  },

  // Get current user profile
  getMe: async () => {
    return await api.get('/auth/me');
  },

  // Logout user
  logout: () => {
    localStorage.removeItem('smart_campus_token');
    localStorage.removeItem('smart_campus_user');
  },

  // Read saved local user
  getStoredUser: () => {
    const userStr = localStorage.getItem('smart_campus_user');
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  getStoredToken: () => {
    return localStorage.getItem('smart_campus_token');
  }
};

export default authService;
