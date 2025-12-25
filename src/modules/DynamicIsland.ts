import { NativeModules, Platform, Linking } from 'react-native';

const { FoodScanActivityManager } = NativeModules;

/**
 * Менеджер для работы с Dynamic Island на iOS
 */
class DynamicIslandManager {
  private isActivityActive: boolean = false;

  /**
   * Проверяет, поддерживаются ли Live Activities на устройстве
   */
  async isSupported(): Promise<boolean> {
    if (Platform.OS !== 'ios') {
      return false;
    }

    return new Promise((resolve) => {
      FoodScanActivityManager?.areActivitiesEnabled((error: any, result: any) => {
        if (error) {
          console.warn('[DynamicIsland] Error checking support:', error);
          resolve(false);
        } else {
          resolve(result?.enabled || false);
        }
      });
    });
  }

  /**
   * Запускает Live Activity в Dynamic Island
   */
  async start(): Promise<boolean> {
    if (this.isActivityActive) {
      console.warn('[DynamicIsland] Activity already active');
      return true;
    }

    if (Platform.OS !== 'ios') {
      console.warn('[DynamicIsland] Only supported on iOS');
      return false;
    }

    return new Promise((resolve) => {
      FoodScanActivityManager?.startActivity((error: any, result: any) => {
        if (error) {
          console.error('[DynamicIsland] Failed to start activity:', error);
          resolve(false);
        } else {
          this.isActivityActive = true;
          console.log('[DynamicIsland] Activity started successfully:', result);
          resolve(true);
        }
      });
    });
  }

  /**
   * Обновляет сообщение в Live Activity
   */
  async update(message: string): Promise<boolean> {
    if (!this.isActivityActive) {
      console.warn('[DynamicIsland] No active activity to update');
      return false;
    }

    if (Platform.OS !== 'ios') {
      return false;
    }

    return new Promise((resolve) => {
      FoodScanActivityManager?.updateActivity(message, (error: any, result: any) => {
        if (error) {
          console.error('[DynamicIsland] Failed to update activity:', error);
          resolve(false);
        } else {
          console.log('[DynamicIsland] Activity updated successfully');
          resolve(true);
        }
      });
    });
  }

  /**
   * Останавливает Live Activity
   */
  async stop(): Promise<boolean> {
    if (!this.isActivityActive) {
      console.warn('[DynamicIsland] No active activity to stop');
      return false;
    }

    if (Platform.OS !== 'ios') {
      return false;
    }

    return new Promise((resolve) => {
      FoodScanActivityManager?.stopActivity((error: any, result: any) => {
        if (error) {
          console.error('[DynamicIsland] Failed to stop activity:', error);
          resolve(false);
        } else {
          this.isActivityActive = false;
          console.log('[DynamicIsland] Activity stopped successfully');
          resolve(true);
        }
      });
    });
  }

  /**
   * Настраивает обработчик для deep links из Dynamic Island
   * @param onScanFood - callback при нажатии на кнопку "Камера"
   * @param onScanGallery - callback при нажатии на кнопку "Галерея"
   */
  setupDeepLinkHandlers(
    onScanFood?: () => void,
    onScanGallery?: () => void
  ): () => void {
    const handleUrl = (event: { url: string }) => {
      console.log('[DynamicIsland] Deep link received:', event.url);
      
      if (event.url === 'calify://scan-food') {
        onScanFood?.();
      } else if (event.url === 'calify://scan-gallery') {
        onScanGallery?.();
      }
    };

    // Подписка на deep links
    const subscription = Linking.addEventListener('url', handleUrl);

    // Проверка, если приложение было запущено через deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleUrl({ url });
      }
    });

    // Возвращаем функцию для отписки
    return () => {
      subscription.remove();
    };
  }

  /**
   * Проверяет, активна ли Live Activity
   */
  isActive(): boolean {
    return this.isActivityActive;
  }
}

// Экспортируем singleton
export const DynamicIsland = new DynamicIslandManager();

// Типы для TypeScript
export type DynamicIslandStatus = {
  isSupported: boolean;
  isActive: boolean;
};

export default DynamicIsland;

