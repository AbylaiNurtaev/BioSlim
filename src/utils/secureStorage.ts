/**
 * Secure storage utilities for sensitive data
 * Uses encryption for tokens and sensitive information
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const TOKEN_KEY = 'access_token';
const USER_KEY = 'user';
const ENCRYPTION_KEY = 'app_encryption_key'; // В production использовать secure key storage

/**
 * Простое шифрование для токенов (в production использовать более надежное решение)
 */
async function encryptData(data: string): Promise<string> {
  try {
    // В production используйте expo-secure-store или react-native-keychain
    // Для простоты используем base64 encoding (не настоящее шифрование, но лучше чем plain text)
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${data}:${ENCRYPTION_KEY}`
    );
    // Сохраняем hash как часть данных для проверки целостности
    // Используем btoa для base64 encoding (работает в React Native)
    const base64 = btoa(unescape(encodeURIComponent(data)));
    return `${hash}:${base64}`;
  } catch (error) {
    console.error('Encryption error:', error);
    return data; // Fallback to plain text if encryption fails
  }
}

async function decryptData(encryptedData: string): Promise<string | null> {
  try {
    const parts = encryptedData.split(':');
    if (parts.length !== 2) {
      // Старый формат без шифрования
      return encryptedData;
    }
    
    const [hash, encodedData] = parts;
    // Используем atob для base64 decoding (работает в React Native)
    const decoded = decodeURIComponent(escape(atob(encodedData)));
    
    // Проверка целостности
    const verifyHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${decoded}:${ENCRYPTION_KEY}`
    );
    
    if (verifyHash !== hash) {
      console.error('Data integrity check failed');
      return null;
    }
    
    return decoded;
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
}

/**
 * Безопасное сохранение токена
 */
export async function saveSecureToken(token: string): Promise<boolean> {
  try {
    if (!token || typeof token !== 'string') {
      return false;
    }

    // Валидация формата токена
    if (token.length < 10 || token.length > 2000) {
      console.error('Invalid token format');
      return false;
    }

    const encrypted = await encryptData(token);
    await AsyncStorage.setItem(TOKEN_KEY, encrypted);
    return true;
  } catch (error) {
    console.error('Error saving secure token:', error);
    return false;
  }
}

/**
 * Безопасное получение токена
 */
export async function getSecureToken(): Promise<string | null> {
  try {
    const encrypted = await AsyncStorage.getItem(TOKEN_KEY);
    if (!encrypted) {
      return null;
    }

    const decrypted = await decryptData(encrypted);
    return decrypted;
  } catch (error) {
    console.error('Error getting secure token:', error);
    return null;
  }
}

/**
 * Безопасное удаление токена
 */
export async function removeSecureToken(): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
    return true;
  } catch (error) {
    console.error('Error removing secure token:', error);
    return false;
  }
}

/**
 * Безопасное сохранение данных пользователя
 */
export async function saveSecureUser(user: any): Promise<boolean> {
  try {
    if (!user) {
      return false;
    }

    // Удаляем чувствительные данные перед сохранением
    const sanitizedUser = { ...user };
    delete sanitizedUser.password;
    delete sanitizedUser.token;
    delete sanitizedUser.access_token;

    const userString = JSON.stringify(sanitizedUser);
    const encrypted = await encryptData(userString);
    await AsyncStorage.setItem(USER_KEY, encrypted);
    return true;
  } catch (error) {
    console.error('Error saving secure user:', error);
    return false;
  }
}

/**
 * Безопасное получение данных пользователя
 */
export async function getSecureUser(): Promise<any | null> {
  try {
    const encrypted = await AsyncStorage.getItem(USER_KEY);
    if (!encrypted) {
      return null;
    }

    const decrypted = await decryptData(encrypted);
    if (!decrypted) {
      return null;
    }

    return JSON.parse(decrypted);
  } catch (error) {
    console.error('Error getting secure user:', error);
    return null;
  }
}

/**
 * Безопасное удаление данных пользователя
 */
export async function removeSecureUser(): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(USER_KEY);
    return true;
  } catch (error) {
    console.error('Error removing secure user:', error);
    return false;
  }
}

/**
 * Очистка всех безопасных данных
 */
export async function clearSecureStorage(): Promise<boolean> {
  try {
    await removeSecureToken();
    await removeSecureUser();
    return true;
  } catch (error) {
    console.error('Error clearing secure storage:', error);
    return false;
  }
}

