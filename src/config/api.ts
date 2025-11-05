// Конфигурация API
// Измените API_URL для работы с вашим сервером
export const API_URL = __DEV__ ? 'http://localhost:3000' : 'https://your-production-url.com';

// API endpoints
export const API_ENDPOINTS = {
  REGISTER: '/auth/register',
  LOGIN: '/auth/login',
  PROFILE: '/auth/profile',
  GOOGLE_MOBILE: '/auth/google/mobile',
};

