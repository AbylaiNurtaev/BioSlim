import { Platform } from 'react-native';
import { areNotificationsSupported } from './notifications';

// Условный импорт expo-notifications для избежания ошибок в Expo Go на Android (SDK 53+)
let Notifications: any;
try {
  if (areNotificationsSupported()) {
    Notifications = require('expo-notifications');
    
    // Настройка обработчика уведомлений
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
} catch (error) {
  console.log('expo-notifications not available:', error);
}

/**
 * Запрашивает разрешения на уведомления
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  // Проверяем поддержку уведомлений
  if (!areNotificationsSupported() || !Notifications) {
    return false;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch (error) {
    console.warn('Failed to request notification permissions:', error);
    return false;
  }
}

/**
 * Создает локальное уведомление для Dynamic Island
 * При нажатии открывает раздел добавления питания
 */
export async function createFoodScanNotification(): Promise<string | null> {
  if (!areNotificationsSupported() || !Notifications) {
    return null;
  }

  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    console.warn('Нет разрешения на уведомления');
    return null;
  }

  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: '📷 Добавить питание',
        body: 'Нажмите, чтобы быстро добавить блюдо',
        data: {
          screen: 'SelectMealType',
          action: 'addFood',
        },
        sound: true,
      },
      trigger: null, // Немедленное уведомление
    });

    return notificationId;
  } catch (error) {
    console.warn('Failed to create notification:', error);
    return null;
  }
}

/**
 * Настраивает обработчик нажатий на уведомления
 */
export function setupNotificationHandler(
  navigation: any
): any | null {
  if (!areNotificationsSupported() || !Notifications) {
    return null;
  }

  try {
    return Notifications.addNotificationResponseReceivedListener((response: any) => {
      const data = response.notification.request.content.data;
      
      if (data?.screen === 'SelectMealType' && data?.action === 'addFood') {
        // Переход в раздел добавления питания
        navigation.navigate('SelectMealType');
      }
    });
  } catch (error) {
    console.warn('Failed to setup notification handler:', error);
    return null;
  }
}

/**
 * Удаляет обработчик уведомлений
 */
export function removeNotificationHandler(
  subscription: any | null
): void {
  if (!subscription || !areNotificationsSupported() || !Notifications) {
    return;
  }

  try {
    Notifications.removeNotificationSubscription(subscription);
  } catch (error) {
    console.warn('Failed to remove notification handler:', error);
  }
}

