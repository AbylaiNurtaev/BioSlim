// Конфигурация API
// URL бэкенда настраивается через переменные окружения в файле .env
import { API_URL as ENV_API_URL, WHATSAPP_PROFILE_ID as ENV_WHATSAPP_PROFILE_ID, WHATSAPP_API_KEY as ENV_WHATSAPP_API_KEY } from '@env';

// Используем URL из .env файла, если он указан, иначе fallback значения
// export const API_URL = ENV_API_URL || (__DEV__ ? 'https://honied-beulah-journalistically.ngrok-free.dev' : 'https://honied-beulah-journalistically.ngrok-free.dev');
// export const API_URL = 'http://localhost:3000'
export const API_URL = 'https://honied-beulah-journalistically.ngrok-free.dev'
// export const API_URL = 'https://bioback-production.up.railway.app'

// API endpoints
export const API_ENDPOINTS = {
  REGISTER: '/auth/register',
  LOGIN: '/auth/login',
  PROFILE: '/auth/profile',
  UPDATE_PROFILE: '/auth/profile',
  GOOGLE_MOBILE: '/auth/google/mobile',
  APPLE_MOBILE: '/auth/apple/mobile',
  GOOGLE_CHECK_EMAIL: '/auth/google/check-email',
  COMPLETE_ONBOARDING: '/auth/complete-onboarding',
  RESOLVE_ACCOUNT_CONFLICT: '/auth/resolve-account-conflict',
  DELETE_ACCOUNT: '/auth/account',
  CALCULATE_NUTRITION: '/auth/calculate-nutrition',
  FOOD_ANALYZE: '/food/analyze',
  FOOD_ANALYZE_TEXT: '/food/analyze-text',
  WELLNESS_LOG: '/wellness/log',
  WELLNESS_LOG_BY_DATE: (date: string) => `/wellness/log/${date}`,
  WELLNESS_RECENT: '/wellness/recent',
  WELLNESS_RANGE: '/wellness/range',
  WELLNESS_MONTH_SUMMARY: '/wellness/month-summary',
  WELLNESS_STATS: '/wellness/stats',
  NUTRITION_LOG: '/nutrition/log',
  NUTRITION_BY_DATE: (date: string) => `/nutrition/date/${date}`,
  NUTRITION_RANGE: '/nutrition/range',
  NUTRITION_STATS: '/nutrition/stats',
  NUTRITION_LOG_ENTRY: (id: string) => `/nutrition/log/${id}`,
  NUTRITION_CALORIES_DAILY: (days: number) => `/nutrition/calories/daily?days=${days}`,
  BODY_TRANSFORM: '/body/transform',
  BODY_TRANSFORM_UPLOAD: '/body/transform/upload',
  DEMO_VIDEO: '/media/demo-video',
  NOTIFICATIONS_DEVICE_AUTH: '/notifications/device',
  NOTIFICATIONS_CHECK_DEVICES: '/notifications/check-devices',
  NOTIFICATIONS_CHECK_DEVICE_BY_TOKEN: (token: string) => `/notifications/devices/check?token=${encodeURIComponent(token)}`,
  WORKOUT_GENERATE: '/workout/generate',
  WORKOUT_BY_DATE: (date: string) => `/workout/day/${date}`,
  WORKOUT_BY_MONTH_DAY: (month: string, day: number) => `/workout/month/${month}/day/${day}`,
  WORKOUT_EXERCISES_BY_DATE: (date: string) => `/workout/exercises/${date}`,
  WORKOUT_WEEK: '/workout/week',
  WORKOUT_WEEK_BY_MONTH: (month: string) => `/workout/week/${month}`,
  WORKOUT_PROGRESS: '/workout/progress',
  WORKOUT_COMPLETION_RANGE: '/workout/completion-range',
  FRIENDS: '/friends',
  FRIENDS_REFERRAL_LINK: '/friends/referral-link',
  FRIENDS_ACCEPT: '/friends/accept',
  HYDRATION_LOG: '/hydration/log',
  HYDRATION_DAILY: '/hydration/daily',
  HYDRATION_BY_DATE: (date: string) => `/hydration/daily?date=${date}`,
  FOOD_RECIPES_FROM_IMAGE: '/food/recipes-from-image',
  SEND_WA_CODE: '/send-wa-code',
  WORKOUT_COMPLETE: (date: string) => `/workout/day/${date}/complete`,
  WORKOUT_EXERCISE_HISTORY: (exerciseTitle: string) => `/workout/exercise/${encodeURIComponent(exerciseTitle)}/history`,
  WORKOUT_EXERCISE_MAX_WEIGHT: (exerciseTitle: string) => `/workout/exercise/${encodeURIComponent(exerciseTitle)}/max-weight`,
  WORKOUT_EXERCISE_LAST: (exerciseTitle: string) => `/workout/exercise/${encodeURIComponent(exerciseTitle)}/last`,
  WORKOUT_EXERCISE_STATS: (exerciseTitle: string) => `/workout/exercise/${encodeURIComponent(exerciseTitle)}/stats`,
  SUPPORT_REQUEST: '/support/request',
  GOAL_DAYS: '/auth/goal-days',
  GOAL_DATE: '/auth/goal-date',
  TIMEZONE: '/auth/timezone',
  MISSED_PLAN_ACK: '/auth/missed-plan/ack',
  SPEECH_TRANSCRIBE: '/speech/transcribe',
  LEADERBOARD: '/auth/leaderboard',
  HINTS: '/auth/hints',
};

// WhatsApp API credentials
export const WHATSAPP_PROFILE_ID = '2930de7e-c104';
export const WHATSAPP_API_KEY = '47738923a6af43df6cd11ebf9c5fed18617db9be';

