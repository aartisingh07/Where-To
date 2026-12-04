import api from './api';

export const outingPlanService = {
  createPlan: async (planData) => {
    const response = await api.post('/outing-plans/create', planData);
    return response.data;
  },

  getMyPlans: async () => {
    const response = await api.get('/outing-plans/my-plans');
    return response.data;
  },

  getPlansWithUser: async (otherUserId) => {
    const response = await api.get(`/outing-plans/with-user/${otherUserId}`);
    return response.data;
  },

  getPlanForRoom: async (roomId) => {
    const response = await api.get(`/outing-plans/room/${roomId}`);
    return response.data;
  },

  sharePlanInDM: async (planId, recipientIds) => {
    const response = await api.post(`/outing-plans/${planId}/share-dm`, { recipientIds });
    return response.data;
  },

  joinSharedPlan: async (planId, fallbackData = {}) => {
    const response = await api.post(`/outing-plans/join-shared/${planId}`, fallbackData);
    return response.data;
  },

  deletePlan: async (planId) => {
    const response = await api.delete(`/outing-plans/${planId}`);
    return response.data;
  },
};
