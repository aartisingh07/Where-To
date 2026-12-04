import api from './api';

export const hangoutService = {
  getPosts: async (params = {}) => {
    const response = await api.get('/hangouts', { params });
    return response.data;
  },

  createPost: async (payload) => {
    const response = await api.post('/hangouts', payload);
    return response.data;
  },

  acceptPost: async (id, message = '') => {
    const response = await api.post(`/hangouts/${id}/accept`, { message });
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/hangouts/${id}/status`, { status });
    return response.data;
  },

  deletePost: async (id) => {
    const response = await api.delete(`/hangouts/${id}`);
    return response.data;
  },
};
