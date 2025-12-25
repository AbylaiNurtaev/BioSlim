import { useEffect, useState } from 'react';
import DynamicIsland from '../modules/DynamicIsland';

/**
 * React Hook для работы с Dynamic Island
 */
export const useDynamicIsland = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Проверяем поддержку при монтировании
    DynamicIsland.isSupported().then((supported) => {
      setIsSupported(supported);
      setIsLoading(false);
    });
  }, []);

  /**
   * Запускает Live Activity
   */
  const start = async (): Promise<boolean> => {
    const success = await DynamicIsland.start();
    if (success) {
      setIsActive(true);
    }
    return success;
  };

  /**
   * Обновляет сообщение
   */
  const update = async (message: string): Promise<boolean> => {
    return await DynamicIsland.update(message);
  };

  /**
   * Останавливает Live Activity
   */
  const stop = async (): Promise<boolean> => {
    const success = await DynamicIsland.stop();
    if (success) {
      setIsActive(false);
    }
    return success;
  };

  /**
   * Настраивает обработчики для deep links
   */
  const setupHandlers = (
    onScanFood?: () => void,
    onScanGallery?: () => void
  ) => {
    return DynamicIsland.setupDeepLinkHandlers(onScanFood, onScanGallery);
  };

  return {
    isSupported,
    isActive,
    isLoading,
    start,
    update,
    stop,
    setupHandlers,
  };
};

export default useDynamicIsland;

