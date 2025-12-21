import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Проверяет, поддерживаются ли push-уведомления на текущей платформе
 * В Expo Go на Android push-уведомления не поддерживаются в SDK 53+
 */
export function areNotificationsSupported(): boolean {
  try {
    // В Expo Go на Android уведомления не работают
    if (Platform.OS === 'android') {
      // executionEnvironment === 'storeClient' означает Expo Go
      const executionEnvironment = Constants.executionEnvironment;
      const isExpoGo = executionEnvironment === 'storeClient';
      
      if (isExpoGo) {
        console.log('Push notifications disabled: Android in Expo Go (SDK 53+)');
        return false;
      }
    }
    
    // На iOS и в development/production builds уведомления работают
    return true;
  } catch (error) {
    // В случае ошибки при проверке, лучше отключить уведомления для безопасности
    console.warn('Error checking notification support:', error);
    return false;
  }
}

/**
 * Проверяет, находимся ли мы в Expo Go
 */
export function isExpoGo(): boolean {
  try {
    return Constants.executionEnvironment === 'storeClient';
  } catch {
    return false;
  }
}

