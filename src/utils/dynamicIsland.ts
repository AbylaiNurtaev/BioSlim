import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Настройка обработчика уведомлений
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Запрашивает разрешения на уведомления
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS !== 'ios') {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

/**
 * Создает локальное уведомление для Dynamic Island
 * При нажатии открывает раздел добавления питания
 */
export async function createFoodScanNotification(): Promise<string | null> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    console.warn('Нет разрешения на уведомления');
    return null;
  }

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
}

/**
 * Настраивает обработчик нажатий на уведомления
 */
export function setupNotificationHandler(
  navigation: any
): Notifications.NotificationResponseListener {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    
    if (data?.screen === 'SelectMealType' && data?.action === 'addFood') {
      // Переход в раздел добавления питания
      navigation.navigate('SelectMealType');
    }
  });
}

/**
 * Удаляет обработчик уведомлений
 */
export function removeNotificationHandler(
  subscription: Notifications.NotificationResponseListener
): void {
  Notifications.removeNotificationSubscription(subscription);
}

