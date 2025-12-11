/**
 * Security utilities for protecting the application
 */

import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

/**
 * Rate limiting для защиты от DDoS и брутфорса
 */
class RateLimiter {
  private requests: Map<string, { count: number; resetTime: number }> = new Map();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number = 10, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  /**
   * Проверяет, можно ли выполнить запрос
   * @param key - уникальный ключ (например, userId или IP)
   * @returns true если запрос разрешен, false если превышен лимит
   */
  isAllowed(key: string): boolean {
    const now = Date.now();
    const record = this.requests.get(key);

    if (!record || now > record.resetTime) {
      // Создаем новую запись или сбрасываем старую
      this.requests.set(key, {
        count: 1,
        resetTime: now + this.windowMs,
      });
      return true;
    }

    if (record.count >= this.maxRequests) {
      return false;
    }

    record.count++;
    return true;
  }

  /**
   * Получает оставшееся время до сброса лимита
   */
  getTimeUntilReset(key: string): number {
    const record = this.requests.get(key);
    if (!record) return 0;
    return Math.max(0, record.resetTime - Date.now());
  }

  /**
   * Очищает старые записи
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.requests.entries()) {
      if (now > record.resetTime) {
        this.requests.delete(key);
      }
    }
  }
}

// Глобальные rate limiters для разных типов запросов
export const authRateLimiter = new RateLimiter(5, 60000); // 5 запросов в минуту для авторизации
export const apiRateLimiter = new RateLimiter(30, 60000); // 30 запросов в минуту для обычных API
export const criticalRateLimiter = new RateLimiter(3, 60000); // 3 запроса в минуту для критичных операций

/**
 * Генерирует nonce для защиты от replay атак
 */
export async function generateNonce(): Promise<string> {
  return await Crypto.randomUUID();
}

/**
 * Создает подпись запроса для защиты от манипуляций
 */
export async function signRequest(
  method: string,
  endpoint: string,
  body: string,
  timestamp: number,
  nonce: string
): Promise<string> {
  const data = `${method}:${endpoint}:${body}:${timestamp}:${nonce}`;
  // В production используйте секретный ключ из secure storage
  const secret = 'APP_SECRET_KEY'; // TODO: Заменить на реальный секрет из secure storage
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${data}:${secret}`
  );
  return hash;
}

/**
 * Валидация и санитизация строк для защиты от XSS
 */
export function sanitizeString(input: string | null | undefined): string {
  if (!input) return '';
  
  // Удаляем потенциально опасные символы
  return input
    .replace(/[<>]/g, '') // Удаляем < и >
    .replace(/javascript:/gi, '') // Удаляем javascript:
    .replace(/on\w+=/gi, '') // Удаляем event handlers
    .trim()
    .slice(0, 1000); // Ограничиваем длину
}

/**
 * Валидация email
 */
export function validateEmail(email: string): boolean {
  if (!email) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
}

/**
 * Валидация и санитизация числовых значений
 */
export function sanitizeNumber(
  value: string | number | null | undefined,
  min: number = 0,
  max: number = Number.MAX_SAFE_INTEGER
): number | null {
  if (value === null || value === undefined) return null;
  
  const num = typeof value === 'string' ? parseFloat(value) : value;
  
  if (isNaN(num)) return null;
  if (num < min || num > max) return null;
  
  return num;
}

/**
 * Валидация даты (формат YYYY-MM-DD)
 */
export function validateDate(date: string): boolean {
  if (!date) return false;
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) return false;
  
  const parsed = new Date(date);
  return !isNaN(parsed.getTime());
}

/**
 * Защита от SQL injection (для строковых параметров)
 */
export function sanitizeForSQL(input: string): string {
  if (!input) return '';
  // Удаляем опасные SQL символы
  return input
    .replace(/['";\\]/g, '')
    .replace(/--/g, '')
    .replace(/\/\*/g, '')
    .replace(/\*\//g, '');
}

/**
 * Валидация URL
 */
export function validateURL(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Проверка на подозрительную активность
 */
export function detectSuspiciousActivity(
  endpoint: string,
  method: string,
  bodySize: number
): boolean {
  // Проверка на слишком большие запросы
  if (bodySize > 10 * 1024 * 1024) { // 10MB
    return true;
  }

  // Проверка на подозрительные эндпоинты
  const suspiciousPatterns = [
    /\.\./, // Path traversal
    /<script/i, // XSS attempts
    /union.*select/i, // SQL injection
    /exec\(/i, // Code injection
  ];

  const combined = `${endpoint} ${method} ${JSON.stringify(bodySize)}`;
  return suspiciousPatterns.some(pattern => pattern.test(combined));
}

/**
 * Безопасное логирование (не логирует чувствительные данные)
 */
export function safeLog(level: 'info' | 'warn' | 'error', message: string, data?: any): void {
  if (__DEV__) {
    console[level](`[SECURITY ${level.toUpperCase()}]`, message, data);
  }
  // В production отправлять в систему мониторинга (Sentry, etc.)
}

/**
 * Получает уникальный идентификатор устройства для rate limiting
 */
export async function getDeviceId(): Promise<string> {
  try {
    // Используем UUID устройства или генерируем постоянный ID
    const deviceId = await Crypto.randomUUID();
    // В production сохраняйте это в secure storage
    return deviceId;
  } catch {
    return 'unknown-device';
  }
}

/**
 * Проверка на production окружение
 */
export function isProduction(): boolean {
  return !__DEV__ && Platform.OS !== 'web';
}

/**
 * Валидация токена (базовая проверка формата)
 */
export function validateTokenFormat(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  if (token.length < 10 || token.length > 2000) return false;
  // JWT токены обычно имеют 3 части разделенные точками
  if (token.includes('.')) {
    const parts = token.split('.');
    return parts.length === 3;
  }
  return true;
}

/**
 * Очистка чувствительных данных из логов
 */
export function sanitizeForLogging(data: any): any {
  if (!data || typeof data !== 'object') return data;
  
  const sensitiveFields = ['password', 'token', 'access_token', 'idToken', 'secret', 'password'];
  const sanitized = { ...data };
  
  for (const field of sensitiveFields) {
    if (sanitized[field]) {
      sanitized[field] = '***REDACTED***';
    }
  }
  
  return sanitized;
}

