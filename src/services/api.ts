import { API_URL, API_ENDPOINTS } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Language } from '../context/LanguageContext';
import {
  authRateLimiter,
  apiRateLimiter,
  criticalRateLimiter,
  generateNonce,
  signRequest,
  sanitizeString,
  validateEmail,
  sanitizeNumber,
  validateDate,
  detectSuspiciousActivity,
  safeLog,
  getDeviceId,
  isProduction,
  validateTokenFormat,
  sanitizeForLogging,
} from '../utils/security';

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

type CacheStrategy = 'cache-first' | 'network-first' | 'stale-while-revalidate';

interface CacheOptions {
  key?: string;
  ttlMs?: number;
  persist?: boolean;
  strategy?: CacheStrategy;
}

interface CacheEntry<T = any> {
  data: T;
  etag?: string;
  lastModified?: string;
  timestamp: number;
}

const CACHE_PREFIX = 'api_cache_';
const DEFAULT_CACHE_TTL = 2 * 60 * 1000; // 2 минуты

interface RegisterData {
  phone: string;
  name: string;
  gender?: string;
  activityLevel?: string;
  referralSource?: string;
  height?: string;
  weight?: string;
  goal?: string;
  weightFluctuation?: string;
  dietType?: string;
  targetWeight?: string;
  age?: number;
  speed?: string;
  useManualCalories?: boolean;
  manualDailyCalories?: number;
  dailyCalories?: number;
  dailyProteins?: number;
  dailyCarbs?: number;
  dailyFats?: number;
  dailyWaterMl?: number;
  goalDays?: number;
  goalStartDate?: string; // ISO format with time
  goalEndDate?: string; // ISO format with time
}

interface LoginData {
  phone: string;
  deviceToken?: string;
  devicePlatform?: 'ios' | 'android' | 'web';
  deviceLocale?: string;
  deviceTimeZone?: string;
}

interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    phone: string;
    name: string;
    email?: string; // Опционально, для совместимости
  };
}

export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface NutritionLogInput {
  date: string; // YYYY-MM-DD
  mealType: MealType;
  mealName: string;
  grams: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber?: number;
  sugar?: number;
  notes?: string;
}

export interface NutritionEntry extends NutritionLogInput {
  _id: string;
  userId?: string;
  dateKey?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NutritionTotals {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  grams: number;
  fiber?: number;
  sugar?: number;
}

export interface NutritionDailyData {
  date: string;
  totals: NutritionTotals;
  meals: Record<MealType, NutritionEntry[]>;
  entries: NutritionEntry[];
}

export interface NutritionStatsData {
  totalEntries: number;
  totalCalories: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
  totalGrams: number;
  averageCaloriesPerDay: number;
  mealsPerType: Record<MealType, number>;
}

export interface DailyCaloriesData {
  date: string;
  totalCalories: number;
}

export interface BodyTransformResponseMeta {
  direction: string;
  deltaKg: number;
}

export interface BodyTransformResponse {
  data: string; // base64_png
  meta: BodyTransformResponseMeta;
}

export interface DeviceAuthorizationRequest {
  token: string;
  platform: 'ios' | 'android' | 'web';
  provider?: string;
  locale?: string;
  timeZone?: string;
  breakfastTime?: string;
  lunchTime?: string;
  dinnerTime?: string;
}

class ApiService {
  private baseUrl: string;
  private requestTimeout: number = 30000; // 30 секунд
  private maxRetries: number = 3;
  private retryDelay: number = 1000; // 1 секунда
  private cacheMemory: Map<string, CacheEntry> = new Map();

  private buildCacheKey(
    endpoint: string,
    method: string,
    cacheOptions?: CacheOptions,
    bodyString?: string
  ): string {
    // Для GET достаточно endpoint; для других методов учитываем body
    if (cacheOptions?.key) {
      return `${CACHE_PREFIX}${cacheOptions.key}`;
    }
    const baseKey = `${method}:${endpoint}`;
    if (method === 'GET') return `${CACHE_PREFIX}${baseKey}`;
    const bodyPart = bodyString ? `:${bodyString}` : '';
    return `${CACHE_PREFIX}${baseKey}${bodyPart}`;
  }

  private isCacheFresh(entry: CacheEntry, ttlMs?: number): boolean {
    const ttl = ttlMs ?? DEFAULT_CACHE_TTL;
    return Date.now() - entry.timestamp < ttl;
  }

  private async getCacheEntry<T>(key: string, persist?: boolean): Promise<CacheEntry<T> | null> {
    // Память
    if (this.cacheMemory.has(key)) {
      return this.cacheMemory.get(key) as CacheEntry<T>;
    }

    if (!persist) return null;

    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      this.cacheMemory.set(key, parsed);
      return parsed;
    } catch (error) {
      safeLog('warn', 'Failed to read cache from storage', { key, error: (error as Error).message });
      return null;
    }
  }

  private async saveCacheEntry<T>(key: string, entry: CacheEntry<T>, persist?: boolean): Promise<void> {
    this.cacheMemory.set(key, entry);
    if (!persist) return;
    try {
      await AsyncStorage.setItem(key, JSON.stringify(entry));
    } catch (error) {
      safeLog('warn', 'Failed to persist cache', { key, error: (error as Error).message });
    }
  }

  /**
   * Очистить кэш по паттерну ключа
   */
  async clearCache(pattern: string): Promise<void> {
    try {
      // Очищаем из памяти
      const keysToDelete: string[] = [];
      this.cacheMemory.forEach((_, key) => {
        if (key.includes(pattern)) {
          keysToDelete.push(key);
        }
      });
      keysToDelete.forEach(key => this.cacheMemory.delete(key));

      // Очищаем из AsyncStorage
      const allKeys = await AsyncStorage.getAllKeys();
      const keysToRemove = allKeys.filter(key => key.includes(CACHE_PREFIX) && key.includes(pattern));
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }
      
      safeLog('info', 'Cache cleared', { pattern, removedCount: keysToDelete.length + keysToRemove.length });
    } catch (error) {
      safeLog('warn', 'Failed to clear cache', { pattern, error: (error as Error).message });
    }
  }

  constructor() {
    this.baseUrl = API_URL;
    
    // Очистка rate limiter каждые 5 минут
    if (typeof setInterval !== 'undefined') {
      setInterval(() => {
        authRateLimiter.cleanup();
        apiRateLimiter.cleanup();
        criticalRateLimiter.cleanup();
      }, 5 * 60 * 1000);
    }
  }

  /**
   * Общий метод для выполнения запросов с защитой
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    securityOptions?: {
      requiresAuth?: boolean;
      isCritical?: boolean;
      skipRateLimit?: boolean;
      skipValidation?: boolean;
      cache?: CacheOptions;
    }
  ): Promise<ApiResponse<T>> {
    const method = options.method || 'GET';
    const bodyString = options.body ? String(options.body) : '';
    const bodySize = new Blob([bodyString]).size;

    try {
      // 0. Подготовка опций кэша (только для GET)
      const cacheOptions = method === 'GET' ? securityOptions?.cache : undefined;
      const cacheStrategy: CacheStrategy = cacheOptions?.strategy || 'cache-first';
      const cacheTtl = cacheOptions?.ttlMs ?? DEFAULT_CACHE_TTL;
      const cacheKey = cacheOptions
        ? this.buildCacheKey(endpoint, method, cacheOptions, bodyString)
        : undefined;
      let cachedEntry: CacheEntry<T> | null = null;

      if (cacheOptions && cacheKey) {
        cachedEntry = await this.getCacheEntry<T>(cacheKey, cacheOptions.persist);
        const isFresh = cachedEntry ? this.isCacheFresh(cachedEntry, cacheTtl) : false;

        // Если стратегия cache-first и данные свежие — возвращаем сразу
        if (cachedEntry && isFresh && cacheStrategy !== 'network-first') {
          return {
            success: true,
            data: cachedEntry.data,
            message: 'from-cache',
          };
        }
      }

      // 1. Проверка на подозрительную активность
      if (detectSuspiciousActivity(endpoint, method, bodySize)) {
        safeLog('warn', 'Suspicious activity detected', { endpoint, method });
        return {
          success: false,
          error: 'Обнаружена подозрительная активность. Запрос отклонен.',
        };
      }

      // 2. Rate limiting
      if (!securityOptions?.skipRateLimit) {
        const deviceId = await getDeviceId();
        const rateLimiter = securityOptions?.isCritical
          ? criticalRateLimiter
          : securityOptions?.requiresAuth
          ? authRateLimiter
          : apiRateLimiter;

        if (!rateLimiter.isAllowed(deviceId)) {
          const timeUntilReset = rateLimiter.getTimeUntilReset(deviceId);
          safeLog('warn', 'Rate limit exceeded', { endpoint, deviceId, timeUntilReset });
          return {
            success: false,
            error: `Слишком много запросов. Попробуйте через ${Math.ceil(timeUntilReset / 1000)} секунд.`,
          };
        }
      }

      // 3. Валидация URL
      const url = `${this.baseUrl}${endpoint}`;
      if (!url.startsWith('https://') && isProduction()) {
        safeLog('error', 'Non-HTTPS request in production', { url });
        return {
          success: false,
          error: 'Безопасное соединение требуется в production',
        };
      }

      // 4. Подготовка заголовков с безопасностью
      const timestamp = Date.now();
      const nonce = await generateNonce();
      const headers: HeadersInit = {
          'Content-Type': 'application/json',
        'X-Request-ID': nonce,
        'X-Timestamp': timestamp.toString(),
          ...options.headers,
      };

      // Conditional headers для кэшируемых GET
      if (cacheOptions && cachedEntry) {
        if (cachedEntry.etag) {
          headers['If-None-Match'] = cachedEntry.etag;
        }
        if (cachedEntry.lastModified) {
          headers['If-Modified-Since'] = cachedEntry.lastModified;
        }
      }

      // 5. Подпись запроса для критичных операций (опционально)
      if (securityOptions?.isCritical && method !== 'GET') {
        try {
          const signature = await signRequest(method, endpoint, bodyString, timestamp, nonce);
          headers['X-Signature'] = signature;
        } catch (signError) {
          safeLog('error', 'Failed to sign request', signError);
        }
      }

      // 6. Выполнение запроса с timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout);

      safeLog('info', 'API Request', sanitizeForLogging({
        endpoint,
        method,
        hasBody: !!options.body,
      }));

      let response: Response;
      let lastError: Error | null = null;

      // Retry logic с exponential backoff
      for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
        try {
          response = await fetch(url, {
            ...options,
            headers,
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          break;
        } catch (error: any) {
          lastError = error;
          if (attempt < this.maxRetries && !error.name?.includes('Abort')) {
            const delay = this.retryDelay * Math.pow(2, attempt);
            safeLog('warn', `Request failed, retrying...`, { attempt: attempt + 1, delay });
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
          clearTimeout(timeoutId);
          throw error;
        }
      }

      if (!response!) {
        throw lastError || new Error('Request failed');
      }

      safeLog('info', 'API Response', {
        endpoint,
        status: response.status,
        statusText: response.statusText,
      });

      // Если сервер вернул 304 и есть кэш — отдаем кэш
      if (response.status === 304 && cacheOptions && cachedEntry) {
        return {
          success: true,
          data: cachedEntry.data,
          message: 'from-cache-304',
        };
      }

      let data;
      try {
        const responseText = await response.text();
        
        // Проверяем, не HTML ли это (обычно начинается с <)
        if (responseText.trim().startsWith('<')) {
          safeLog('error', 'Server returned HTML instead of JSON', { endpoint, status: response.status });
          // Пытаемся извлечь полезную информацию из HTML
          const titleMatch = responseText.match(/<title[^>]*>([^<]+)<\/title>/i);
          const errorMatch = responseText.match(/<h1[^>]*>([^<]+)<\/h1>/i) || responseText.match(/<p[^>]*>([^<]+)<\/p>/i);
          const errorMessage = titleMatch?.[1] || errorMatch?.[1] || `HTTP ${response.status}`;
          
          return {
            success: false,
            error: `Сервер вернул ошибку: ${errorMessage}. Возможно, проблема на стороне сервера или неправильный URL.`,
          };
        }
        
        // Если ответ пустой, но статус OK - возвращаем пустой объект
        if (!responseText.trim()) {
          return {
            success: true,
            data: {} as T,
          };
        }
        
        // Пытаемся распарсить как JSON
        data = JSON.parse(responseText);
        safeLog('info', 'API Response data', sanitizeForLogging(data));
      } catch (jsonError: any) {
        safeLog('error', 'Failed to parse JSON response', { endpoint, error: jsonError.message });
        return {
          success: false,
          error: `Ошибка обработки ответа сервера (HTTP ${response.status}). Сервер вернул некорректные данные.`,
        };
      }

      if (!response.ok) {
        const errorMessage = data.message || data.error || `HTTP ${response.status}`;
        // Не логируем 404 ошибки как критические (эндпоинт может не существовать)
        if (response.status === 404) {
          safeLog('info', 'API endpoint not found', { endpoint });
        } else if (response.status === 401 || response.status === 403) {
          safeLog('warn', 'Authentication/Authorization error', { endpoint, status: response.status });
        } else if (response.status >= 500) {
          safeLog('error', 'Server error', { endpoint, status: response.status, error: errorMessage });
        } else {
          safeLog('warn', 'API Error response', { endpoint, status: response.status, error: errorMessage });
        }
        return {
          success: false,
          error: Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage,
        };
      }

      // Кэшируем успешный ответ для GET
      if (method === 'GET' && cacheOptions && cacheKey) {
        const cacheEntry: CacheEntry = {
          data,
          etag: response.headers.get('etag') || cachedEntry?.etag,
          lastModified: response.headers.get('last-modified') || cachedEntry?.lastModified,
          timestamp: Date.now(),
        };
        await this.saveCacheEntry(cacheKey, cacheEntry, cacheOptions.persist);
      }

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      // Обработка timeout
      if (error.name === 'AbortError' || error.message?.includes('aborted')) {
        safeLog('error', 'Request timeout', { endpoint, timeout: this.requestTimeout });
        return {
          success: false,
          error: 'Превышено время ожидания ответа от сервера. Попробуйте позже.',
        };
      }

      safeLog('error', 'API Exception', { endpoint, error: error.message });
      
      // Проверяем конкретные типы ошибок
      if (error.message?.includes('Network request failed') || error.message?.includes('Failed to fetch')) {
        return {
          success: false,
          error: 'Не удалось подключиться к серверу. Проверьте подключение к интернету.',
        };
      }
      
      return {
        success: false,
        error: error.message || 'Ошибка подключения к серверу',
      };
    }
  }

  /**
   * Регистрация нового пользователя
   */
  async register(userData: RegisterData): Promise<ApiResponse<AuthResponse>> {
    // Валидация и санитизация данных
    const sanitizedData: RegisterData = {
      phone: sanitizeString(userData.phone),
      name: sanitizeString(userData.name),
      gender: userData.gender ? sanitizeString(userData.gender) : undefined,
      activityLevel: userData.activityLevel ? sanitizeString(userData.activityLevel) : undefined,
      referralSource: userData.referralSource ? sanitizeString(userData.referralSource) : undefined,
      height: userData.height ? String(sanitizeNumber(userData.height, 50, 250) || '') : undefined,
      weight: userData.weight ? String(sanitizeNumber(userData.weight, 20, 300) || '') : undefined,
      goal: userData.goal ? sanitizeString(userData.goal) : undefined,
      targetWeight: userData.targetWeight ? String(sanitizeNumber(userData.targetWeight, 20, 300) || '') : undefined,
      speed: userData.speed ? sanitizeString(userData.speed) : undefined,
      dietType: userData.dietType ? sanitizeString(userData.dietType) : undefined,
      weightFluctuation: userData.weightFluctuation ? sanitizeString(userData.weightFluctuation) : undefined,
      goalDays: userData.goalDays ? sanitizeNumber(userData.goalDays, 30, 100) : undefined,
      // ISO даты не нужно санитизировать через sanitizeString - они уже в безопасном формате
      // Просто проверяем, что это валидная ISO строка
      goalStartDate: userData.goalStartDate && typeof userData.goalStartDate === 'string' 
        ? (userData.goalStartDate.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/) ? userData.goalStartDate : undefined)
        : undefined,
      goalEndDate: userData.goalEndDate && typeof userData.goalEndDate === 'string'
        ? (userData.goalEndDate.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/) ? userData.goalEndDate : undefined)
        : undefined,
    };

    // Базовая валидация обязательных полей
    if (!sanitizedData.phone || !sanitizedData.name) {
      return {
        success: false,
        error: 'Телефон и имя обязательны для регистрации',
      };
    }

    // Детальное логирование для отладки
    console.log('🔴 API register - sanitizedData:', JSON.stringify(sanitizedData, null, 2));
    console.log('🔴 API register - goalDays:', sanitizedData.goalDays);
    console.log('🔴 API register - goalStartDate:', sanitizedData.goalStartDate);
    console.log('🔴 API register - goalEndDate:', sanitizedData.goalEndDate);
    console.log('🔴 API register - goalEndDate type:', typeof sanitizedData.goalEndDate);
    console.log('🔴 API register - body to send:', JSON.stringify(sanitizedData));

    return this.request<AuthResponse>(
      API_ENDPOINTS.REGISTER,
      {
      method: 'POST',
        body: JSON.stringify(sanitizedData),
      },
      {
        requiresAuth: false,
        isCritical: true, // Регистрация - критичная операция
      }
    );
  }

  /**
   * Вход пользователя
   */
  async login(credentials: LoginData): Promise<ApiResponse<AuthResponse>> {
    // Валидация и санитизация
    const sanitizedPhone = sanitizeString(credentials.phone);
    
    if (!sanitizedPhone) {
      return {
        success: false,
        error: 'Телефон обязателен для входа',
      };
    }

    // Формируем тело запроса с данными устройства (если они переданы)
    const requestBody: any = { phone: sanitizedPhone };
    
    if (credentials.deviceToken) {
      requestBody.deviceToken = credentials.deviceToken;
    }
    if (credentials.devicePlatform) {
      requestBody.devicePlatform = credentials.devicePlatform;
    }
    if (credentials.deviceLocale) {
      requestBody.deviceLocale = credentials.deviceLocale;
    }
    if (credentials.deviceTimeZone) {
      requestBody.deviceTimeZone = credentials.deviceTimeZone;
    }

    return this.request<AuthResponse>(
      API_ENDPOINTS.LOGIN,
      {
      method: 'POST',
        body: JSON.stringify(requestBody),
      },
      {
        requiresAuth: false,
        isCritical: true, // Вход - критичная операция
      }
    );
  }

  /**
   * Получение профиля пользователя
   */
  async getProfile(token: string): Promise<ApiResponse> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    return this.request(
      API_ENDPOINTS.PROFILE,
      {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Обновление профиля пользователя
   */
  async updateProfile(token: string, profileData: Partial<RegisterData>): Promise<ApiResponse<{ message: string; user: any }>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // Валидация и санитизация данных профиля
    const sanitizedData: Partial<RegisterData> = {};
    if (profileData.name) sanitizedData.name = sanitizeString(profileData.name);
    if (profileData.gender) sanitizedData.gender = sanitizeString(profileData.gender);
    if (profileData.activityLevel) sanitizedData.activityLevel = sanitizeString(profileData.activityLevel);
    if (profileData.referralSource) sanitizedData.referralSource = sanitizeString(profileData.referralSource);
    if (profileData.height) sanitizedData.height = String(sanitizeNumber(profileData.height, 50, 250) || '');
    if (profileData.weight) sanitizedData.weight = String(sanitizeNumber(profileData.weight, 20, 300) || '');
    if (profileData.goal) sanitizedData.goal = sanitizeString(profileData.goal);
    if (profileData.targetWeight) sanitizedData.targetWeight = String(sanitizeNumber(profileData.targetWeight, 20, 300) || '');
    if (profileData.speed) sanitizedData.speed = sanitizeString(profileData.speed);
    if (profileData.dietType) sanitizedData.dietType = sanitizeString(profileData.dietType);
    if (profileData.weightFluctuation) sanitizedData.weightFluctuation = sanitizeString(profileData.weightFluctuation);
    if (profileData.age) sanitizedData.age = sanitizeNumber(profileData.age, 13, 120);

    return this.request<{ message: string; user: any }>(
      API_ENDPOINTS.UPDATE_PROFILE,
      {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
        body: JSON.stringify(sanitizedData),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Обновление настройки подсказок
   */
  async updateHintsEnabled(token: string, hintsEnabled: boolean): Promise<ApiResponse<{ message: string; user: any }>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    return this.request<{ message: string; user: any }>(
      API_ENDPOINTS.HINTS,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ hintsEnabled }),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Регистрация устройства для push-уведомлений
   */
  async registerDeviceAuthorization(
    authToken: string,
    payload: DeviceAuthorizationRequest
  ): Promise<ApiResponse> {
    return this.request(API_ENDPOINTS.NOTIFICATIONS_DEVICE_AUTH, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
  }

  /**
   * Проверка наличия зарегистрированных устройств для уведомлений
   */
  async checkDevices(authToken: string): Promise<ApiResponse<{ hasDevices: boolean; deviceCount: number }>> {
    return this.request(
      API_ENDPOINTS.NOTIFICATIONS_CHECK_DEVICES,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Проверка конкретного устройства по токену
   */
  async checkDeviceByToken(authToken: string, deviceToken: string): Promise<ApiResponse<{ registered: boolean }>> {
    return this.request(
      API_ENDPOINTS.NOTIFICATIONS_CHECK_DEVICE_BY_TOKEN(deviceToken),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Завершение onboarding для пользователя, который уже получил токен при первом входе
   * Новый формат: принимает объект с idToken, isClerkToken, userId и onboardingData
   */
  async completeOnboarding(
    payload: { idToken: string; isClerkToken: boolean; userId?: string; onboardingData: RegisterData } | string,
    onboardingData?: RegisterData
  ): Promise<ApiResponse<AuthResponse & { requiresOnboarding?: boolean; success?: boolean; message?: string }>> {
    // Поддержка старого формата для обратной совместимости
    let idToken: string;
    let isClerkToken: boolean;
    let userId: string | undefined;
    let dataToSanitize: RegisterData;

    // КРИТИЧЕСКАЯ ПРОВЕРКА - что пришло в метод
    console.log('🚨 API completeOnboarding - RAW payload type:', typeof payload);
    console.log('🚨 API completeOnboarding - RAW payload:', JSON.stringify(payload, null, 2));
    
    if (typeof payload === 'string') {
      // Старый формат: token, onboardingData
      idToken = payload;
      isClerkToken = true; // По умолчанию для обратной совместимости
      dataToSanitize = onboardingData || {};
      console.log('⚠️ Using OLD format (string token)');
    } else {
      // Новый формат: объект с idToken, isClerkToken, userId, onboardingData
      idToken = payload.idToken;
      isClerkToken = payload.isClerkToken;
      userId = payload.userId;
      dataToSanitize = payload.onboardingData;
      console.log('✅ Using NEW format (object)');
      console.log('🚨 API completeOnboarding - payload.onboardingData type:', typeof payload.onboardingData);
      console.log('🚨 API completeOnboarding - payload.onboardingData:', JSON.stringify(payload.onboardingData, null, 2));
    }

    // Логирование ДО санитизации
    console.log('🔵 API completeOnboarding - dataToSanitize (BEFORE sanitization):', JSON.stringify(dataToSanitize, null, 2));
    console.log('🔵 API completeOnboarding - dataToSanitize type:', typeof dataToSanitize);
    console.log('🔵 API completeOnboarding - dataToSanitize keys:', dataToSanitize ? Object.keys(dataToSanitize) : 'null/undefined');
    console.log('🔵 API completeOnboarding - goalDays (BEFORE):', dataToSanitize?.goalDays);
    console.log('🔵 API completeOnboarding - goalStartDate (BEFORE):', dataToSanitize?.goalStartDate);
    console.log('🔵 API completeOnboarding - goalEndDate (BEFORE):', dataToSanitize?.goalEndDate);

    // Валидация и санитизация данных
    const sanitizedData: RegisterData = {
      name: sanitizeString(dataToSanitize.name),
      gender: dataToSanitize.gender ? sanitizeString(dataToSanitize.gender) : undefined,
      activityLevel: dataToSanitize.activityLevel ? sanitizeString(dataToSanitize.activityLevel) : undefined,
      referralSource: dataToSanitize.referralSource ? sanitizeString(dataToSanitize.referralSource) : undefined,
      height: dataToSanitize.height ? String(sanitizeNumber(dataToSanitize.height, 50, 250) || '') : undefined,
      weight: dataToSanitize.weight ? String(sanitizeNumber(dataToSanitize.weight, 20, 300) || '') : undefined,
      goal: dataToSanitize.goal ? sanitizeString(dataToSanitize.goal) : undefined,
      targetWeight: dataToSanitize.targetWeight ? String(sanitizeNumber(dataToSanitize.targetWeight, 20, 300) || '') : undefined,
      speed: dataToSanitize.speed ? sanitizeString(dataToSanitize.speed) : undefined,
      dietType: dataToSanitize.dietType ? sanitizeString(dataToSanitize.dietType) : undefined,
      weightFluctuation: dataToSanitize.weightFluctuation ? sanitizeString(dataToSanitize.weightFluctuation) : undefined,
      useManualCalories: dataToSanitize.useManualCalories,
      manualDailyCalories: dataToSanitize.manualDailyCalories ? String(sanitizeNumber(dataToSanitize.manualDailyCalories, 500, 10000) || '') : undefined,
      // Обрабатываем goalDays, goalStartDate и goalEndDate
      // ВАЖНО: не используем тернарный оператор с undefined, чтобы поля не терялись
      ...(dataToSanitize.goalDays !== undefined && dataToSanitize.goalDays !== null 
        ? { goalDays: sanitizeNumber(dataToSanitize.goalDays, 30, 100) || undefined }
        : {}),
      // ISO даты не нужно санитизировать через sanitizeString - они уже в безопасном формате
      // Просто проверяем, что это валидная ISO строка
      ...(dataToSanitize.goalStartDate && typeof dataToSanitize.goalStartDate === 'string' && 
          dataToSanitize.goalStartDate.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/)
        ? { goalStartDate: dataToSanitize.goalStartDate }
        : {}),
      ...(dataToSanitize.goalEndDate && typeof dataToSanitize.goalEndDate === 'string' &&
          dataToSanitize.goalEndDate.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/)
        ? { goalEndDate: dataToSanitize.goalEndDate }
        : {}),
    };

    // Удаляем пустые поля (но сохраняем useManualCalories даже если false)
    Object.keys(sanitizedData).forEach(key => {
      if (key === 'useManualCalories') {
        // Сохраняем useManualCalories всегда
        return;
      }
      if (key === 'manualDailyCalories' && sanitizedData.useManualCalories) {
        // Сохраняем manualDailyCalories только если useManualCalories = true
        return;
      }
      // Удаляем goalStartDate и goalEndDate только если они undefined
      // Если они есть (даже если были вычислены), сохраняем их
      if (key === 'goalStartDate' || key === 'goalEndDate') {
        if (!sanitizedData[key]) {
          delete sanitizedData[key];
        }
        return;
      }
      if (!sanitizedData[key] && sanitizedData[key] !== 0 && sanitizedData[key] !== false) {
        delete sanitizedData[key];
      }
    });
    
    // Если useManualCalories = false, удаляем manualDailyCalories
    if (!sanitizedData.useManualCalories && sanitizedData.manualDailyCalories) {
      delete sanitizedData.manualDailyCalories;
    }

    // Детальное логирование для отладки
    console.log('🔴 API completeOnboarding - sanitizedData:', JSON.stringify(sanitizedData, null, 2));
    console.log('🔴 API completeOnboarding - goalDays:', sanitizedData.goalDays);
    console.log('🔴 API completeOnboarding - goalStartDate:', sanitizedData.goalStartDate);
    console.log('🔴 API completeOnboarding - goalEndDate:', sanitizedData.goalEndDate);

    if (!validateTokenFormat(idToken)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // Формируем тело запроса в новом формате
    const requestBody: any = {
      idToken: idToken,
      isClerkToken: isClerkToken,
      onboardingData: sanitizedData,
    };

    // Добавляем userId если он есть
    if (userId) {
      requestBody.userId = userId;
    }

    return this.request<AuthResponse & { requiresOnboarding?: boolean; success?: boolean; message?: string; accountExists?: boolean }>(
      API_ENDPOINTS.COMPLETE_ONBOARDING,
      {
        method: 'POST',
        body: JSON.stringify(requestBody),
      },
      {
        requiresAuth: false, // Не используем Authorization header, токен в теле запроса
        isCritical: true,
      }
    );
  }

  /**
   * Удалить аккаунт пользователя
   */
  async deleteAccount(token: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<{ message: string }>(
      API_ENDPOINTS.DELETE_ACCOUNT,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      {
        requiresAuth: true,
        isCritical: true,
      }
    );
  }

  /**
   * Разрешение конфликта аккаунтов
   * Когда пользователь пытается зарегистрироваться, но аккаунт уже существует
   */
  async resolveAccountConflict(payload: {
    idToken: string;
    isClerkToken: boolean;
    userId?: string;
    useExisting: boolean;
    onboardingData?: RegisterData;
  }): Promise<ApiResponse<AuthResponse>> {
    const { idToken, isClerkToken, userId, useExisting, onboardingData } = payload;

    if (!validateTokenFormat(idToken)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    const requestBody: any = {
      idToken: idToken,
      isClerkToken: isClerkToken,
      useExisting: useExisting,
    };

    // Добавляем userId если он есть
    if (userId) {
      requestBody.userId = userId;
    }

    // Если useExisting = false, добавляем onboardingData для замены данных
    if (!useExisting && onboardingData) {
      // Валидация и санитизация данных
      const sanitizedData: RegisterData = {
        name: sanitizeString(onboardingData.name),
        gender: onboardingData.gender ? sanitizeString(onboardingData.gender) : undefined,
        activityLevel: onboardingData.activityLevel ? sanitizeString(onboardingData.activityLevel) : undefined,
        referralSource: onboardingData.referralSource ? sanitizeString(onboardingData.referralSource) : undefined,
        height: onboardingData.height ? String(sanitizeNumber(onboardingData.height, 50, 250) || '') : undefined,
        weight: onboardingData.weight ? String(sanitizeNumber(onboardingData.weight, 20, 300) || '') : undefined,
        goal: onboardingData.goal ? sanitizeString(onboardingData.goal) : undefined,
        targetWeight: onboardingData.targetWeight ? String(sanitizeNumber(onboardingData.targetWeight, 20, 300) || '') : undefined,
        speed: onboardingData.speed ? sanitizeString(onboardingData.speed) : undefined,
        dietType: onboardingData.dietType ? sanitizeString(onboardingData.dietType) : undefined,
        weightFluctuation: onboardingData.weightFluctuation ? sanitizeString(onboardingData.weightFluctuation) : undefined,
        useManualCalories: onboardingData.useManualCalories,
        manualDailyCalories: onboardingData.manualDailyCalories ? String(sanitizeNumber(onboardingData.manualDailyCalories, 500, 10000) || '') : undefined,
      };

      // Удаляем пустые поля
      Object.keys(sanitizedData).forEach(key => {
        if (key === 'useManualCalories') {
          return;
        }
        if (key === 'manualDailyCalories' && sanitizedData.useManualCalories) {
          return;
        }
        if (!sanitizedData[key] && sanitizedData[key] !== 0 && sanitizedData[key] !== false) {
          delete sanitizedData[key];
        }
      });
      
      if (!sanitizedData.useManualCalories && sanitizedData.manualDailyCalories) {
        delete sanitizedData.manualDailyCalories;
      }

      requestBody.onboardingData = sanitizedData;
    }

    return this.request<AuthResponse>(
      API_ENDPOINTS.RESOLVE_ACCOUNT_CONFLICT,
      {
        method: 'POST',
        body: JSON.stringify(requestBody),
      },
      {
        requiresAuth: false,
        isCritical: true,
      }
    );
  }

  /**
   * Расчёт питания до регистрации
   */
  async calculateNutrition(data: {
    gender: string;
    height: number;
    weight: number;
    targetWeight?: number;
    age: number;
    activityLevel?: string;
    goal: string;
    dietType?: string;
  }): Promise<ApiResponse<{
    nutrition: {
      dailyCalories: number;
      dailyProteins: number;
      dailyCarbs: number;
      dailyFats: number;
      dailyWaterMl: number;
    };
  }>> {
    const sanitizedData = {
      gender: sanitizeString(data.gender),
      height: sanitizeNumber(data.height, 50, 250),
      weight: sanitizeNumber(data.weight, 20, 300),
      age: sanitizeNumber(data.age, 13, 100),
      goal: sanitizeString(data.goal),
      ...(data.targetWeight && { targetWeight: sanitizeNumber(data.targetWeight, 20, 300) }),
      ...(data.activityLevel && { activityLevel: sanitizeString(data.activityLevel) }),
      ...(data.dietType && { dietType: sanitizeString(data.dietType) }),
    };

    return this.request<{
      nutrition: {
        dailyCalories: number;
        dailyProteins: number;
        dailyCarbs: number;
        dailyFats: number;
        dailyWaterMl: number;
      };
    }>(
      API_ENDPOINTS.CALCULATE_NUTRITION,
      {
        method: 'POST',
        body: JSON.stringify(sanitizedData),
      },
      {
        requiresAuth: false,
      }
    );
  }

  /**
   * Проверка существования пользователя по email (Google)
   */
  async checkEmailByGoogle(email: string): Promise<ApiResponse<{ exists: boolean; user: any | null }>> {
    // Валидация email
    const sanitizedEmail = sanitizeString(email);
    if (!validateEmail(sanitizedEmail)) {
      return {
        success: false,
        error: 'Неверный формат email',
      };
    }

    return this.request<{ exists: boolean; user: any | null }>(
      API_ENDPOINTS.GOOGLE_CHECK_EMAIL,
      {
        method: 'POST',
        body: JSON.stringify({ email: sanitizedEmail }),
      },
      {
        requiresAuth: false,
      }
    );
  }

  /**
   * Вход/регистрация через Google (mobile)
   * @param payload - объект с idToken (Clerk session token), userId и опционально onboardingData и isClerkToken
   */
  async googleSignIn(
    payload: { idToken: string; userId?: string; isClerkToken?: boolean; onboardingData?: RegisterData }
  ): Promise<ApiResponse<AuthResponse & { isNewUser?: boolean; action?: string }>> {
    // Валидация токена
    if (!validateTokenFormat(payload.idToken)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    const requestBody: any = {
      idToken: payload.idToken,
    };

    // Если это Clerk token, добавляем флаг и userId для бэкенда
    if (payload.isClerkToken) {
      requestBody.isClerkToken = true;
      if (payload.userId) {
        requestBody.userId = sanitizeString(payload.userId);
      }
    }

    // Если есть данные опроса, валидируем и санитизируем их
    if (payload.onboardingData) {
      requestBody.onboardingData = {
        name: sanitizeString(payload.onboardingData.name),
        gender: payload.onboardingData.gender ? sanitizeString(payload.onboardingData.gender) : undefined,
        activityLevel: payload.onboardingData.activityLevel ? sanitizeString(payload.onboardingData.activityLevel) : undefined,
        referralSource: payload.onboardingData.referralSource ? sanitizeString(payload.onboardingData.referralSource) : undefined,
        height: payload.onboardingData.height ? String(sanitizeNumber(payload.onboardingData.height, 50, 250) || '') : undefined,
        weight: payload.onboardingData.weight ? String(sanitizeNumber(payload.onboardingData.weight, 20, 300) || '') : undefined,
        goal: payload.onboardingData.goal ? sanitizeString(payload.onboardingData.goal) : undefined,
        targetWeight: payload.onboardingData.targetWeight ? String(sanitizeNumber(payload.onboardingData.targetWeight, 20, 300) || '') : undefined,
        speed: payload.onboardingData.speed ? sanitizeString(payload.onboardingData.speed) : undefined,
        dietType: payload.onboardingData.dietType ? sanitizeString(payload.onboardingData.dietType) : undefined,
        weightFluctuation: payload.onboardingData.weightFluctuation ? sanitizeString(payload.onboardingData.weightFluctuation) : undefined,
      };
    }

    safeLog('info', 'Google Sign-In Request', sanitizeForLogging({
      endpoint: API_ENDPOINTS.GOOGLE_MOBILE,
      hasOnboardingData: !!payload.onboardingData,
      isClerkToken: payload.isClerkToken,
    }));

    return this.request<AuthResponse & { isNewUser?: boolean; action?: string }>(
      API_ENDPOINTS.GOOGLE_MOBILE,
      {
        method: 'POST',
        body: JSON.stringify(requestBody),
      },
      {
        requiresAuth: false,
        isCritical: true, // Google авторизация - критичная операция
      }
    );
  }

  /**
   * Вход/регистрация через Apple (mobile, Clerk session token)
   * @param payload - объект с idToken (Clerk session token), userId и опционально onboardingData и isClerkToken
   */
  async appleSignIn(
    payload: { idToken: string; userId?: string; isClerkToken?: boolean; onboardingData?: RegisterData }
  ): Promise<ApiResponse<AuthResponse & { isNewUser?: boolean; action?: string }>> {
    if (!validateTokenFormat(payload.idToken)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    const requestBody: any = {
      idToken: payload.idToken,
    };

    if (payload.isClerkToken) {
      requestBody.isClerkToken = true;
      if (payload.userId) {
        requestBody.userId = sanitizeString(payload.userId);
      }
    }

    if (payload.onboardingData) {
      requestBody.onboardingData = {
        name: sanitizeString(payload.onboardingData.name),
        gender: payload.onboardingData.gender ? sanitizeString(payload.onboardingData.gender) : undefined,
        activityLevel: payload.onboardingData.activityLevel ? sanitizeString(payload.onboardingData.activityLevel) : undefined,
        referralSource: payload.onboardingData.referralSource ? sanitizeString(payload.onboardingData.referralSource) : undefined,
        height: payload.onboardingData.height ? String(sanitizeNumber(payload.onboardingData.height, 50, 250) || '') : undefined,
        weight: payload.onboardingData.weight ? String(sanitizeNumber(payload.onboardingData.weight, 20, 300) || '') : undefined,
        goal: payload.onboardingData.goal ? sanitizeString(payload.onboardingData.goal) : undefined,
        targetWeight: payload.onboardingData.targetWeight ? String(sanitizeNumber(payload.onboardingData.targetWeight, 20, 300) || '') : undefined,
        speed: payload.onboardingData.speed ? sanitizeString(payload.onboardingData.speed) : undefined,
        dietType: payload.onboardingData.dietType ? sanitizeString(payload.onboardingData.dietType) : undefined,
        weightFluctuation: payload.onboardingData.weightFluctuation ? sanitizeString(payload.onboardingData.weightFluctuation) : undefined,
      };
    }

    safeLog('info', 'Apple Sign-In Request', sanitizeForLogging({
      endpoint: API_ENDPOINTS.APPLE_MOBILE,
      hasOnboardingData: !!payload.onboardingData,
      isClerkToken: payload.isClerkToken,
    }));

    return this.request<AuthResponse & { isNewUser?: boolean; action?: string }>(
      API_ENDPOINTS.APPLE_MOBILE,
      {
        method: 'POST',
        body: JSON.stringify(requestBody),
      },
      {
        requiresAuth: false,
        isCritical: true,
      }
    );
  }

  /**
   * Отправка кода через WhatsApp
   */
  async sendWhatsAppCode(profileId: string, apiKey: string, clientNumber: string): Promise<ApiResponse<{ code: string }>> {
    // Используем внешний URL для WhatsApp API
    const whatsappApiUrl = 'https://evolution-send-text-message-api-calify-production.up.railway.app';
    
    // Убеждаемся, что номер в правильном формате (7XXXXXXXXXX - 11 цифр)
    let formattedNumber = clientNumber.replace(/\D/g, ''); // Убираем все нецифровые символы
    if (formattedNumber.startsWith('8')) {
      formattedNumber = '7' + formattedNumber.slice(1);
    }
    if (!formattedNumber.startsWith('7')) {
      formattedNumber = '7' + formattedNumber;
    }
    // Ограничиваем до 11 цифр
    formattedNumber = formattedNumber.slice(0, 11);
    
    console.log('Sending WhatsApp code:', {
      url: `${whatsappApiUrl}/send-wa-code`,
      profile_id: profileId,
      api_key: apiKey,
      client_number: formattedNumber,
    });
    
    try {
      const response = await fetch(`${whatsappApiUrl}/send-wa-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          profile_id: profileId,
          api_key: apiKey,
          client_number: formattedNumber,
        }),
      });

      const data = await response.json();
      
      console.log('WhatsApp API response:', {
        status: response.status,
        ok: response.ok,
        data: data,
      });

      if (!response.ok) {
        return {
          success: false,
          error: data.message || data.error || `Failed to send WhatsApp code (${response.status})`,
        };
      }

      return {
        success: true,
        data: data,
      };
    } catch (error: any) {
      console.error('WhatsApp API error:', error);
      return {
        success: false,
        error: error.message || 'Failed to send WhatsApp code',
      };
    }
  }

  /**
   * Анализ еды по фотографии
   */
  async analyzeFoodImage(
    token: string,
    base64Image: string,
    language: 'ru' | 'kz' | 'en' = 'en'
  ): Promise<ApiResponse<FoodAnalysisResponse>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // Валидация размера изображения (максимум 10MB в base64)
    if (!base64Image || base64Image.length > 15 * 1024 * 1024) {
      return {
        success: false,
        error: 'Размер изображения слишком большой (максимум 10MB)',
      };
    }

    // Нормализация base64: если префикс data:image... отсутствует, добавляем jpeg по умолчанию
    let normalizedBase64 = base64Image.trim();
    const hasPrefix = /^data:image\/(jpeg|jpg|png|webp);base64,/.test(normalizedBase64);
    if (!hasPrefix) {
      normalizedBase64 = `data:image/jpeg;base64,${normalizedBase64}`;
    }

    // Повторная проверка формата base64
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,/.test(normalizedBase64)) {
      return {
        success: false,
        error: 'Неверный формат изображения',
      };
    }

    return this.request<FoodAnalysisResponse>(
      API_ENDPOINTS.FOOD_ANALYZE,
      {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ image: normalizedBase64, language }),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Анализ еды по текстовому описанию
   */
  async analyzeFoodText(
    token: string,
    description: string,
    language: Language = 'ru'
  ): Promise<ApiResponse<FoodAnalysisResponse>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // Валидация и санитизация описания
    const sanitizedDescription = sanitizeString(description);
    if (!sanitizedDescription || sanitizedDescription.length < 3) {
      return {
        success: false,
        error: 'Описание должно содержать минимум 3 символа',
      };
    }

    if (sanitizedDescription.length > 500) {
      return {
        success: false,
        error: 'Описание слишком длинное (максимум 500 символов)',
      };
    }

    return this.request<FoodAnalysisResponse>(
      API_ENDPOINTS.FOOD_ANALYZE_TEXT,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ description: sanitizedDescription, language }),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Транскрипция речи в текст
   */
  async transcribeSpeech(
    token: string,
    audioBase64: string,
    language: Language = 'ru'
  ): Promise<ApiResponse<{ text: string }>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    if (!audioBase64 || audioBase64.length === 0) {
      return {
        success: false,
        error: 'Аудио файл пустой',
      };
    }

    return this.request<{ text: string }>(
      API_ENDPOINTS.SPEECH_TRANSCRIBE,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ audio: audioBase64, language }),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Рецепты из продуктов по фото
   */
  async getRecipesFromImage(
    token: string,
    base64Image: string,
    options?: {
      goal?: string;
      dietType?: string;
      mealType?: MealType;
      text?: string;
      language?: 'ru' | 'kz' | 'en';
    }
  ): Promise<ApiResponse<{ detectedIngredients: any[]; recipes: any[] }>> {
    const body: any = {};

    if (base64Image) {
      body.image = base64Image;
    }

    if (options?.text) {
      body.text = options.text;
    }

    if (options?.goal) body.goal = options.goal;
    if (options?.dietType) body.dietType = options.dietType;
    if (options?.mealType) body.mealType = options.mealType;
    if (options?.language) body.language = options.language;

    return this.request<{ detectedIngredients: any[]; recipes: any[] }>(API_ENDPOINTS.FOOD_RECIPES_FROM_IMAGE, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  }

  /**
   * Создать/Обновить запись wellness за день
   */
  async logWellness(token: string, data: WellnessLogData): Promise<ApiResponse<WellnessLogResponse>> {
    return this.request<WellnessLogResponse>(
      API_ENDPOINTS.WELLNESS_LOG,
      {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Получить запись за конкретный день
   */
  async getWellnessByDate(token: string, date: string): Promise<ApiResponse<WellnessLog>> {
    // Валидация токена перед запросом
    if (!token || typeof token !== 'string' || token.trim().length === 0) {
      console.error('❌ getWellnessByDate: Invalid or missing token');
      return {
        success: false,
        error: 'Токен авторизации отсутствует или невалиден',
      };
    }

    // Проверка формата токена (JWT обычно начинается с определенных символов)
    if (!validateTokenFormat(token)) {
      console.error('❌ getWellnessByDate: Token format validation failed');
      return {
        success: false,
        error: 'Неверный формат токена авторизации',
      };
    }

    console.log('✅ getWellnessByDate: Token validated, length:', token.length);

    return this.request<WellnessLog>(
      API_ENDPOINTS.WELLNESS_LOG_BY_DATE(date),
      {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      },
      {
        requiresAuth: true,
        cache: {
          key: `wellness:${date}`,
          ttlMs: 5 * 60 * 1000,
          persist: true,
          strategy: 'cache-first',
        },
      }
    );
  }

  /**
   * Получить последние записи
   */
  async getRecentWellness(token: string, limit: number = 7): Promise<ApiResponse<WellnessRecentResponse>> {
    return this.request<WellnessRecentResponse>(
      `${API_ENDPOINTS.WELLNESS_RECENT}?limit=${limit}`,
      {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      },
      {
        requiresAuth: true,
        cache: {
          key: `wellness:recent:${limit}`,
          ttlMs: 2 * 60 * 1000,
          persist: true,
          strategy: 'cache-first',
        },
      }
    );
  }

  /**
   * Получить записи wellness за период
   */
  async getWellnessRange(token: string, startDate: string, endDate: string): Promise<ApiResponse<WellnessLog[]>> {
    return this.request<WellnessLog[]>(
      `${API_ENDPOINTS.WELLNESS_RANGE}?startDate=${startDate}&endDate=${endDate}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      {
        requiresAuth: true,
        cache: {
          key: `wellness:range:${startDate}:${endDate}`,
          ttlMs: 5 * 60 * 1000,
          persist: true,
          strategy: 'cache-first',
        },
      }
    );
  }

  /**
   * Получить сводку за месяц (вода + сон + стресс)
   */
  async getWellnessMonthSummary(token: string, month?: string): Promise<ApiResponse<Array<{
    date: string;
    waterMl: number;
    sleepHours: number;
    stressLevel: number;
  }>>> {
    const url = month 
      ? `${API_ENDPOINTS.WELLNESS_MONTH_SUMMARY}?month=${month}`
      : API_ENDPOINTS.WELLNESS_MONTH_SUMMARY;
    
    return this.request(
      url,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      {
        requiresAuth: true,
        cache: {
          key: `wellness:month-summary:${month || 'current'}`,
          ttlMs: 30 * 1000, // Уменьшаем до 30 секунд
          persist: true,
          strategy: 'network-first', // Изменяем на network-first для свежих данных
        },
      }
    );
  }

  /**
   * Добавить запись о питании
   */
  async addNutritionEntry(token: string, data: NutritionLogInput): Promise<ApiResponse<NutritionEntry>> {
    const response = await this.request<{ success: boolean; message?: string; data: NutritionEntry }>(
      API_ENDPOINTS.NUTRITION_LOG,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const entry: NutritionEntry = payload?.data || payload;

    return {
      success: true,
      data: entry,
      message: payload?.message,
    };
  }

  /**
   * Получить питание за день
   */
  async getNutritionByDate(token: string, date: string, force: boolean = false): Promise<ApiResponse<NutritionDailyData | null>> {
    // Валидация токена перед запросом
    if (!token || typeof token !== 'string' || token.trim().length === 0) {
      console.error('❌ getNutritionByDate: Invalid or missing token');
      return {
        success: false,
        error: 'Токен авторизации отсутствует или невалиден',
      };
    }

    // Проверка формата токена (JWT обычно начинается с определенных символов)
    if (!validateTokenFormat(token)) {
      console.error('❌ getNutritionByDate: Token format validation failed');
      return {
        success: false,
        error: 'Неверный формат токена авторизации',
      };
    }

    console.log('✅ getNutritionByDate: Token validated, length:', token.length, force ? '(forced)' : '');

    const response = await this.request<{ success: boolean; data: NutritionDailyData | null }>(
      API_ENDPOINTS.NUTRITION_BY_DATE(date),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      {
        requiresAuth: true,
        cache: {
          key: `nutrition:${date}`,
          ttlMs: 5 * 60 * 1000, // 5 минут для даты
          persist: true,
          strategy: force ? 'network-first' : 'cache-first',
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const dailyData: NutritionDailyData | null = payload?.data ?? payload ?? null;

    return {
      success: true,
      data: dailyData,
    };
  }

  /**
   * Получить калории за последние дни
   */
  async getDailyCalories(token: string, days: number = 10): Promise<ApiResponse<DailyCaloriesData[]>> {
    const endpoint = API_ENDPOINTS.NUTRITION_CALORIES_DAILY(days);
    
    const response = await this.request<{ success: boolean; data: DailyCaloriesData[] }>(
      endpoint,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return {
        success: false,
        error: response.error || 'Failed to load daily calories',
        data: [],
      };
    }

    const payload: any = response.data;
    const caloriesData: DailyCaloriesData[] = Array.isArray(payload?.data) 
      ? payload.data 
      : Array.isArray(payload) 
        ? payload 
        : [];

    return {
      success: true,
      data: caloriesData,
    };
  }

  /**
   * Трансформация тела (новый эндпоинт /body/transform)
   */
  async transformBody(
    token: string,
    payload: { imageBase64: string; goal?: '+' | '-'; weightDelta?: number; style?: string }
  ): Promise<ApiResponse<BodyTransformResponse>> {
    const normalizedPayload = { ...payload };

    // Если weightDelta не передан, используем goal: "+" => +20, "-" => -20, иначе fallback -20
    if (typeof normalizedPayload.weightDelta !== 'number') {
      if (normalizedPayload.goal === '+') {
        normalizedPayload.weightDelta = 20;
      } else if (normalizedPayload.goal === '-') {
        normalizedPayload.weightDelta = -20;
      } else {
        normalizedPayload.weightDelta = -20;
      }
    }
    const response = await this.request<{ success: boolean; data: string; meta: BodyTransformResponseMeta }>(
      API_ENDPOINTS.BODY_TRANSFORM,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.success) {
      return response as ApiResponse<BodyTransformResponse>;
    }

    const raw: any = response.data;
    const data = raw?.data ?? raw;

    return {
      success: true,
      data: {
        data: data,
        meta: raw.meta,
      },
    };
  }

  /**
   * Получить записи за период
   */
  async getNutritionRange(
    token: string,
    startDate: string,
    endDate: string
  ): Promise<ApiResponse<{ count: number; data: NutritionEntry[] }>> {
    const response = await this.request<{ success: boolean; count: number; data: NutritionEntry[] }>(
      `${API_ENDPOINTS.NUTRITION_RANGE}?startDate=${startDate}&endDate=${endDate}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: {
        count: payload?.count ?? payload?.data?.length ?? 0,
        data: payload?.data || [],
      },
    };
  }

  /**
   * Получить статистику за период
   */
  async getNutritionStats(
    token: string,
    startDate: string,
    endDate: string
  ): Promise<ApiResponse<NutritionStatsData>> {
    const response = await this.request<{ success: boolean; data: NutritionStatsData }>(
      `${API_ENDPOINTS.NUTRITION_STATS}?startDate=${startDate}&endDate=${endDate}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const stats: NutritionStatsData = payload?.data || payload;

    return {
      success: true,
      data: stats,
    };
  }

  /**
   * Обновить запись о питании
   */
  async updateNutritionEntry(
    token: string,
    id: string,
    data: Partial<NutritionLogInput>
  ): Promise<ApiResponse<NutritionEntry>> {
    const response = await this.request<{ success: boolean; message?: string; data: NutritionEntry }>(
      API_ENDPOINTS.NUTRITION_LOG_ENTRY(id),
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const entry: NutritionEntry = payload?.data || payload;

    return {
      success: true,
      data: entry,
      message: payload?.message,
    };
  }

  /**
   * Удалить запись о питании
   */
  async deleteNutritionEntry(token: string, id: string): Promise<ApiResponse<{ message?: string }>> {
    const response = await this.request<{ success: boolean; message?: string }>(
      API_ENDPOINTS.NUTRITION_LOG_ENTRY(id),
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      message: payload?.message,
    };
  }

  /**
   * Генерация тренировки
   */
  async generateWorkout(
    token: string,
    data: WorkoutGenerateRequest
  ): Promise<ApiResponse<WorkoutGenerateResponse>> {
    const response = await this.request<WorkoutGenerateResponse>(
      API_ENDPOINTS.WORKOUT_GENERATE,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
      message: payload?.message,
    };
  }

  /**
   * Диапазон выполнений тренировок для графиков
   */
  async getWorkoutCompletionRange(
    token: string,
    start?: string,
    end?: string
  ): Promise<ApiResponse<{ date: string; completed: boolean; workoutTitle?: string; focus?: string }[]>> {
    if (!token) {
      return { success: false, error: 'Не указан токен' };
    }

    const query: string[] = [];
    if (start) query.push(`start=${encodeURIComponent(start)}`);
    if (end) query.push(`end=${encodeURIComponent(end)}`);
    const url =
      query.length > 0
        ? `${API_ENDPOINTS.WORKOUT_COMPLETION_RANGE}?${query.join('&')}`
        : API_ENDPOINTS.WORKOUT_COMPLETION_RANGE;

    const response = await this.request(
      url,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Диапазон выполнений тренировок (для графиков)
   */
  async getWorkoutCompletionRange(
    token: string,
    start?: string,
    end?: string
  ): Promise<ApiResponse<{ date: string; completed: boolean; workoutTitle?: string; focus?: string }[]>> {
    if (!token) {
      return { success: false, error: 'Не указан токен' };
    }

    const query = [];
    if (start) query.push(`start=${encodeURIComponent(start)}`);
    if (end) query.push(`end=${encodeURIComponent(end)}`);
    const url =
      query.length > 0
        ? `${API_ENDPOINTS.WORKOUT_COMPLETION_RANGE}?${query.join('&')}`
        : API_ENDPOINTS.WORKOUT_COMPLETION_RANGE;

    const response = await this.request(
      url,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Получить тренировку на конкретную дату
   */
  async getWorkoutByDate(
    token: string,
    date: string // YYYY-MM-DD
  ): Promise<ApiResponse<WorkoutByDateResponse>> {
    const response = await this.request<WorkoutByDateResponse>(
      API_ENDPOINTS.WORKOUT_BY_DATE(date),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const innerSuccess = payload?.success;
    const innerData = payload?.data;

    // Бэкенд может вернуть { success: false, data: null, message: '...' } с HTTP 200
    if (innerSuccess === false || !innerData) {
      return {
        success: false,
        error: payload?.message || 'Тренировка на эту дату не найдена',
      };
    }

    return {
      success: true,
      data: innerData,
    };
  }

  /**
   * Получить тренировку по месяцу и дню
   */
  async getWorkoutByMonthDay(
    token: string,
    month: string, // YYYY-MM
    day: number
  ): Promise<ApiResponse<WorkoutByDateResponse>> {
    const response = await this.request<WorkoutByDateResponse>(
      API_ENDPOINTS.WORKOUT_BY_MONTH_DAY(month, day),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Получить упражнения на конкретный день (новый endpoint)
   */
  async getWorkoutExercisesByDate(
    token: string,
    date: string // YYYY-MM-DD
  ): Promise<ApiResponse<WorkoutByDateResponse>> {
    const response = await this.request<WorkoutByDateResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISES_BY_DATE(date),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    const innerSuccess = payload?.success;
    const innerData = payload?.data;

    // Бэкенд может вернуть { success: false, data: null, message: '...' } с HTTP 200
    if (innerSuccess === false || !innerData) {
      return {
        success: false,
        error: payload?.message || 'Тренировка на эту дату не найдена',
      };
    }

    return {
      success: true,
      data: innerData,
    };
  }

  /**
   * Прогресс активного плана тренировок
   */
  async getWorkoutProgress(token: string): Promise<ApiResponse<WorkoutProgress>> {
    const response = await this.request<{ success?: boolean; data?: WorkoutProgress }>(
      API_ENDPOINTS.WORKOUT_PROGRESS,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Получить список друзей
   */
  async getFriends(token: string): Promise<ApiResponse<FriendData[]>> {
    const response = await this.request<{ success?: boolean; data?: FriendData[]; friends?: FriendData[] }>(
      API_ENDPOINTS.FRIENDS,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    let rawFriends = payload?.friends || payload?.data || payload || [];
    
    // Если это не массив, пытаемся преобразовать
    if (!Array.isArray(rawFriends)) {
      if (rawFriends && typeof rawFriends === 'object') {
        rawFriends = [rawFriends];
      } else {
        rawFriends = [];
      }
    }

    // Маппим данные из API в формат FriendData
    const friends: FriendData[] = rawFriends.map((friend: any, index: number) => {
      // Преобразуем workoutsProgressLabel в planProgress
      let planProgress: FriendPlanProgress | string = '0/0';
      if (friend.workoutsProgressLabel) {
        planProgress = friend.workoutsProgressLabel;
      } else if (friend.workoutsCompleted !== undefined && friend.workoutsTotal !== undefined) {
        planProgress = {
          completed: friend.workoutsCompleted || 0,
          total: friend.workoutsTotal || 0,
        };
      }

      return {
        id: friend.userId || friend.id || `friend-${index}`,
        name: friend.name || 'Без имени',
        goal: friend.goal || 'не указана',
        currentWeight: friend.currentWeight || null,
        targetWeight: friend.targetWeight || null,
        caloriesPerDay: friend.dailyCalories || friend.caloriesPerDay || 0,
        todayCalories: friend.todayCalories || 0,
        caloriesProgress: friend.caloriesProgress || 0,
        planProgress,
        hasActivePlan: friend.hasActivePlan || false,
        planMonth: friend.planMonth || null,
      };
    });

    return {
      success: true,
      data: friends,
    };
  }

  /**
   * Получить реферальную ссылку
   */
  async getFriendsReferralLink(token: string): Promise<ApiResponse<ReferralLinkResponse>> {
    const response = await this.request<{ success?: boolean; data?: ReferralLinkResponse }>(
      API_ENDPOINTS.FRIENDS_REFERRAL_LINK,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Принять приглашение по коду
   */
  async acceptFriendInvite(token: string, code: string): Promise<ApiResponse<{ message?: string }>> {
    return this.request<{ success?: boolean; data?: { message?: string }; message?: string }>(
      API_ENDPOINTS.FRIENDS_ACCEPT,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ referralCode: code }),
      }
    );
  }

  /**
   * Получить лидерборд по стрику
   */
  async getLeaderboard(token: string): Promise<ApiResponse<LeaderboardResponse>> {
    const response = await this.request<{ success?: boolean; data?: LeaderboardResponse }>(
      API_ENDPOINTS.LEADERBOARD,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;
    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Логировать потребление воды
   */
  async logHydration(token: string, data: HydrationLogInput): Promise<ApiResponse<any>> {
    console.log('🌐 API logHydration - URL:', `${this.baseUrl}${API_ENDPOINTS.HYDRATION_LOG}`);
    console.log('🌐 API logHydration - Data:', JSON.stringify(data));
    const result = await this.request(API_ENDPOINTS.HYDRATION_LOG, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    console.log('🌐 API logHydration - Response:', JSON.stringify(result, null, 2));
    return result;
  }

  /**
   * Получить данные о гидратации за день
   */
  async getHydrationDaily(token: string, date?: string): Promise<ApiResponse<HydrationDailyResponse>> {
    const endpoint = date ? API_ENDPOINTS.HYDRATION_BY_DATE(date) : API_ENDPOINTS.HYDRATION_DAILY;
    console.log('🌐 API getHydrationDaily - URL:', `${this.baseUrl}${endpoint}`);
    console.log('🌐 API getHydrationDaily - Date:', date || 'today');
    const result = await this.request<HydrationDailyResponse>(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('🌐 API getHydrationDaily - Response:', JSON.stringify(result, null, 2));
    return result;
  }

  /**
   * Получить тренировки текущей недели
   */
  async getWorkoutWeek(
    token: string,
    month?: string // YYYY-MM, опционально
  ): Promise<ApiResponse<WorkoutWeekResponse>> {
    const endpoint = month 
      ? API_ENDPOINTS.WORKOUT_WEEK_BY_MONTH(month)
      : API_ENDPOINTS.WORKOUT_WEEK;
    
    const response = await this.request<WorkoutWeekResponse>(
      endpoint,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.success) {
      return response;
    }

    const payload: any = response.data;

    return {
      success: true,
      data: payload?.data || payload,
    };
  }

  /**
   * Сохранить результаты тренировки
   */
  async completeWorkout(
    token: string,
    date: string,
    data: WorkoutCompleteRequest
  ): Promise<ApiResponse<{ message: string; success: boolean }>> {
    return this.request<{ message: string; success: boolean }>(
      API_ENDPOINTS.WORKOUT_COMPLETE(date),
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );
  }

  /**
   * Получить историю упражнения
   */
  async getExerciseHistory(
    token: string,
    exerciseTitle: string,
    limit: number = 10
  ): Promise<ApiResponse<ExerciseHistoryResponse>> {
    const endpoint = `${API_ENDPOINTS.WORKOUT_EXERCISE_HISTORY(exerciseTitle)}?limit=${limit}`;
    return this.request<ExerciseHistoryResponse>(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  /**
   * Получить максимальный вес для упражнения
   */
  async getExerciseMaxWeight(
    token: string,
    exerciseTitle: string
  ): Promise<ApiResponse<MaxWeightResponse>> {
    return this.request<MaxWeightResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISE_MAX_WEIGHT(exerciseTitle),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  }

  /**
   * Получить последнюю тренировку для упражнения
   */
  async getExerciseLastWorkout(
    token: string,
    exerciseTitle: string
  ): Promise<ApiResponse<LastWorkoutResponse>> {
    return this.request<LastWorkoutResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISE_LAST(exerciseTitle),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  }

  /**
   * Получить статистику упражнения
   */
  async getExerciseStats(
    token: string,
    exerciseTitle: string
  ): Promise<ApiResponse<ExerciseStatsResponse>> {
    return this.request<ExerciseStatsResponse>(
      API_ENDPOINTS.WORKOUT_EXERCISE_STATS(exerciseTitle),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  }

  async submitSupportRequest(payload: {
    subject: string;
    message: string;
    contactEmail?: string;
  }): Promise<ApiResponse<{ message?: string }>> {
    return this.request<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.SUPPORT_REQUEST,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  }

  /**
   * Обновление даты достижения цели
   */
  async updateGoalDate(
    token: string,
    goalEndDate: string,
    goalStartDate?: string
  ): Promise<ApiResponse<{
    success: boolean;
    message: string;
    user: {
      goalDays: number;
      goalStartDate: string;
      goalEndDate: string;
      daysRemaining: number;
    };
  }>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // Валидация ISO формата даты
    const isoDateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    if (!goalEndDate || !isoDateRegex.test(goalEndDate)) {
      return {
        success: false,
        error: 'Неверный формат даты. Ожидается ISO формат (YYYY-MM-DDTHH:mm:ss.sssZ)',
      };
    }

    if (goalStartDate && !isoDateRegex.test(goalStartDate)) {
      return {
        success: false,
        error: 'Неверный формат даты начала. Ожидается ISO формат (YYYY-MM-DDTHH:mm:ss.sssZ)',
      };
    }

    const payload: { goalEndDate: string; goalStartDate?: string } = {
      goalEndDate,
    };

    if (goalStartDate) {
      payload.goalStartDate = goalStartDate;
    }

    return this.request<{
      success: boolean;
      message: string;
      user: {
        goalDays: number;
        goalStartDate: string;
        goalEndDate: string;
        daysRemaining: number;
      };
    }>(
      API_ENDPOINTS.GOAL_DATE,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Обновить дни до достижения цели
   * Теперь отправляет goalEndDate (рекомендуется) вместо goalDays
   */
  async updateGoalDays(
    token: string,
    goalDays: number
  ): Promise<ApiResponse<{
    success: boolean;
    message: string;
    user: {
      goalDays: number;
      goalStartDate: string;
      goalEndDate: string;
      daysRemaining: number;
    };
  }>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // ВАЛИДАЦИЯ: убеждаемся, что goalDays - это валидное число
    const goalDaysNumber = typeof goalDays === 'number' ? goalDays : Number(goalDays);
    if (isNaN(goalDaysNumber) || goalDaysNumber <= 0) {
      console.error('❌ updateGoalDays: Invalid goalDays value:', goalDays, 'type:', typeof goalDays);
      return {
        success: false,
        error: 'Количество дней должно быть положительным числом',
      };
    }

    const sanitizedGoalDays = sanitizeNumber(goalDaysNumber, 30, 100);
    if (!sanitizedGoalDays) {
      console.error('❌ updateGoalDays: goalDays out of range:', goalDaysNumber, 'Expected 30-100');
      return {
        success: false,
        error: 'Количество дней должно быть от 30 до 100',
      };
    }

    // Убеждаемся, что sanitizedGoalDays - это число, а не строка
    const finalGoalDays = typeof sanitizedGoalDays === 'number' ? sanitizedGoalDays : Number(sanitizedGoalDays);
    if (isNaN(finalGoalDays)) {
      console.error('❌ updateGoalDays: sanitizedGoalDays is not a number:', sanitizedGoalDays);
      return {
        success: false,
        error: 'Ошибка валидации данных',
      };
    }

    console.log('📤 updateGoalDays: Sending to backend:', {
      goalDays: finalGoalDays,
      type: typeof finalGoalDays,
      isNumber: typeof finalGoalDays === 'number'
    });

    // Вычисляем goalStartDate и goalEndDate из goalDays
    const now = new Date();
    const goalStartDate = now.toISOString();
    const endDate = new Date(now);
    endDate.setDate(endDate.getDate() + finalGoalDays);
    const goalEndDate = endDate.toISOString();

    // Отправляем goalEndDate (рекомендуется) и goalStartDate
    return this.request<{
      success: boolean;
      message: string;
      user: {
        goalDays: number;
        goalStartDate: string;
        goalEndDate: string;
        daysRemaining: number;
      };
    }>(
      API_ENDPOINTS.GOAL_DAYS,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          goalEndDate, // Отправляем goalEndDate (рекомендуется)
          goalStartDate, // Также отправляем goalStartDate
          // goalDays оставляем для обратной совместимости, но бэкенд будет использовать goalEndDate
          // ВАЖНО: отправляем как число, а не строку
          goalDays: finalGoalDays 
        }),
      },
      {
        requiresAuth: true,
        isCritical: false,
      }
    );
  }

  /**
   * Установить/обновить timezone пользователя
   */
  async updateTimezone(
    token: string,
    timezone: string
  ): Promise<ApiResponse<{ message?: string; user?: any }>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // Валидация timezone (должна быть строка, например "Europe/Moscow")
    if (!timezone || typeof timezone !== 'string' || timezone.trim().length === 0) {
      return {
        success: false,
        error: 'Timezone обязателен',
      };
    }

    return this.request<{ message?: string; user?: any }>(
      API_ENDPOINTS.TIMEZONE,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ timezone: timezone.trim() }),
      },
      {
        requiresAuth: true,
      }
    );
  }

  /**
   * Подтвердить показ попапа о пропущенном плане
   */
  async acknowledgeMissedPlan(
    token: string,
    dateKey: string
  ): Promise<ApiResponse<{ message?: string }>> {
    if (!validateTokenFormat(token)) {
      return {
        success: false,
        error: 'Неверный формат токена',
      };
    }

    // Валидация dateKey (должен быть строкой формата YYYY-MM-DD)
    if (!dateKey || typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return {
        success: false,
        error: 'Неверный формат dateKey (ожидается YYYY-MM-DD)',
      };
    }

    return this.request<{ message?: string }>(
      API_ENDPOINTS.MISSED_PLAN_ACK,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dateKey }),
      },
      {
        requiresAuth: true,
      }
    );
  }
}

// Типы для анализа еды
export interface NutritionFacts {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  sugar: string;
  sodium: string;
  cholesterol: string;
}

export interface FoodAnalysis {
  identifiedFood: string;
  portionSize: string;
  recognizedServingSize: string;
  nutritionFactsPerPortion: NutritionFacts;
  nutritionFactsPer100g: NutritionFacts;
  additionalNotes: string[];
}

export interface FoodAnalysisResponse {
  foodAnalysis: FoodAnalysis;
}

// Типы для Wellness API
export interface WellnessLogData {
  date: string; // YYYY-MM-DD формат строго обязателен
  sleepHours: string; // Строка с числом часов (например "7.5")
  stressLevel: number; // Числовой уровень стресса 0-10
  notes?: string; // Опциональные заметки
}

export interface WellnessLog {
  _id: string;
  userId: string;
  date: string;
  sleepHours: string;
  stressLevel: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WellnessLogResponse {
  message: string;
  data: WellnessLog;
}

export interface WellnessRecentResponse {
  count: number;
  data: WellnessLog[];
}

// Типы для генерации тренировок
export interface WorkoutGenerateRequest {
  gender: 'male' | 'female';
  level: 'beginner' | 'intermediate' | 'advanced';
  goal: 'muscle_gain' | 'weight_loss' | 'maintenance';
  muscleFocus: string[]; // массив групп мышц, например, ['back', 'legs', 'chest']
  location: 'home' | 'gym'; // Сервер принимает только 'gym' или 'home'
  availableEquipment: string[];
  exercisesCount: number;
  workoutFrequency?: number; // количество тренировок в неделю (1-7)
  month?: string; // YYYY-MM, опционально
}

export interface WorkoutExercise {
  id: string;
  name: string;
  description?: string;
  sets: number;
  reps: string;
  rest?: string;
  tempo?: string;
  equipment?: string;
  tips?: string[];
}

export interface GeneratedWorkout {
  id: string;
  day: string;
  label: string;
  focus?: string;
  duration: string;
  intensity: string;
  calories: number;
  exercises: WorkoutExercise[];
  isRest?: boolean;
}

export interface WorkoutGenerateResponse {
  workouts: GeneratedWorkout[];
  message?: string;
}

// Типы для получения тренировки по дате
export interface WorkoutExerciseDuration {
  type: 'reps' | 'time' | 'distance';
  value: number;
}

export interface WorkoutDayExercise {
  id: number;
  title: string;
  muscleGroup: string;
  equipment: string;
  video: string;
  duration: WorkoutExerciseDuration;
  description?: string;
}

export interface WorkoutByDateResponse {
  day: number;
  date: string; // YYYY-MM-DD
  workoutTitle: string;
  focus: string;
  level: string;
  duration?: number; // Длительность в минутах (опционально, может быть в новом endpoint)
  exercises: WorkoutDayExercise[];
}

// Типы для получения тренировок недели
export interface WeekWorkout {
  day: number;
  date: string; // YYYY-MM-DD
  workoutTitle: string;
  focus: string;
  level: string;
  exercises: WorkoutDayExercise[];
}

export interface WorkoutWeekResponse {
  week: number;
  startDay: number;
  endDay: number;
  workouts: WeekWorkout[];
}

export interface FriendPlanProgress {
  completed: number;
  total: number;
}

export interface FriendData {
  id: string;
  name: string;
  goal: string;
  currentWeight: number | null;
  targetWeight: number | null;
  caloriesPerDay: number;
  todayCalories?: number; // Сколько съел за сегодня
  caloriesProgress?: number; // Процент выполнения (todayCalories/caloriesPerDay * 100)
  planProgress: FriendPlanProgress | string;
  hasActivePlan?: boolean; // Есть ли активный план
  planMonth?: string; // Месяц плана (например "2025-12")
}

export interface ReferralLinkResponse {
  code: string;
  link?: string;
  url?: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  picture?: string;
  streak: number;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  currentUser?: {
    rank: number | null; // null если стрик меньше 1 дня
    userId: string;
    name: string;
    picture?: string;
    streak: number;
  };
}

export interface WorkoutProgress {
  completed: number;
  total: number;
}

export interface HydrationLogInput {
  amountMl: number;
  date: string; // YYYY-MM-DD формат строго обязателен
}

export interface HydrationDailyResponse {
  userId: string;
  date: string;
  totalWaterMl: number;
  _id?: string;
  updatedAt?: string;
  createdAt?: string;
}

// Типы для сохранения результатов тренировки
export interface WorkoutSet {
  setNumber: number;
  reps: number;
  weight: number;
  completed: boolean;
}

export interface WorkoutExerciseComplete {
  exerciseId: number;
  exerciseTitle: string;
  sets: WorkoutSet[];
}

export interface WorkoutCompleteRequest {
  completed: boolean;
  exercises: WorkoutExerciseComplete[];
}

export interface ExerciseHistoryEntry {
  date: string;
  sets: WorkoutSet[];
  exerciseTitle: string;
}

export interface ExerciseHistoryResponse {
  history: ExerciseHistoryEntry[];
}

export interface MaxWeightResponse {
  maxWeight: number;
  date: string;
  exerciseTitle: string;
}

export interface LastWorkoutResponse {
  date: string;
  sets: WorkoutSet[];
  exerciseTitle: string;
}

export interface ExerciseStatsResponse {
  totalWorkouts: number;
  maxWeight: number;
  averageWeight: number;
  totalSets: number;
  exerciseTitle: string;
}

export const apiService = new ApiService();
export type {
  RegisterData,
  LoginData,
  AuthResponse,
  ApiResponse,
  NutritionLogInput,
  NutritionEntry,
  NutritionTotals,
  NutritionDailyData,
  NutritionStatsData,
};
export type { MealType };
export type {
  WorkoutGenerateRequest,
  WorkoutExercise,
  GeneratedWorkout,
  WorkoutGenerateResponse,
  WorkoutByDateResponse,
  WorkoutDayExercise,
  WorkoutExerciseDuration,
  WorkoutWeekResponse,
  WeekWorkout,
  FriendData,
  FriendPlanProgress,
  ReferralLinkResponse,
  LeaderboardEntry,
  LeaderboardResponse,
  WorkoutProgress,
  HydrationLogInput,
  HydrationDailyResponse,
  WorkoutSet,
  WorkoutExerciseComplete,
  WorkoutCompleteRequest,
  ExerciseHistoryEntry,
  ExerciseHistoryResponse,
  MaxWeightResponse,
  LastWorkoutResponse,
  ExerciseStatsResponse,
};

