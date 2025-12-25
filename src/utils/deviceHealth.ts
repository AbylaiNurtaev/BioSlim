import { Platform } from 'react-native';

export interface HealthAppInfo {
  name: string;
  package: string;
  displayName: string;
}

/**
 * Определяет приложение здоровья по умолчанию для текущего Android устройства
 */
export const getDeviceHealthApp = (): HealthAppInfo => {
  if (Platform.OS !== 'android') {
    return {
      name: 'Apple Health',
      package: 'com.apple.health',
      displayName: 'Apple Health',
    };
  }

  const brand = (Platform.constants as any)?.Brand?.toLowerCase() || '';
  const manufacturer = (Platform.constants as any)?.Manufacturer?.toLowerCase() || '';
  const deviceInfo = `${brand} ${manufacturer}`.toLowerCase();

  console.log('📱 Информация об устройстве:', { brand, manufacturer, deviceInfo });

  // Samsung
  if (deviceInfo.includes('samsung') || deviceInfo.includes('galaxy')) {
    return {
      name: 'Samsung Health',
      package: 'com.samsung.shealth',
      displayName: 'Samsung Health',
    };
  }

  // Xiaomi
  if (deviceInfo.includes('xiaomi') || deviceInfo.includes('redmi') || deviceInfo.includes('mi ')) {
    return {
      name: 'Mi Health',
      package: 'com.mi.health',
      displayName: 'Mi Health',
    };
  }

  // Huawei
  if (deviceInfo.includes('huawei') || deviceInfo.includes('honor')) {
    return {
      name: 'Huawei Health',
      package: 'com.huawei.health',
      displayName: 'Huawei Health',
    };
  }

  // OnePlus
  if (deviceInfo.includes('oneplus')) {
    return {
      name: 'OnePlus Health',
      package: 'com.oneplus.healthchecker',
      displayName: 'OnePlus Health',
    };
  }

  // Oppo
  if (deviceInfo.includes('oppo')) {
    return {
      name: 'HeyTap Health',
      package: 'com.heytap.health',
      displayName: 'HeyTap Health',
    };
  }

  // Vivo
  if (deviceInfo.includes('vivo')) {
    return {
      name: 'Vivo Health',
      package: 'com.vivo.health',
      displayName: 'Vivo Health',
    };
  }

  // Проверяем версию Android для Health Connect (Android 14+)
  const apiLevel = Platform.Version;
  if (typeof apiLevel === 'number' && apiLevel >= 34) {
    // Android 14+ (API 34+) - используем Health Connect
    return {
      name: 'Health Connect',
      package: 'com.google.android.apps.healthdata',
      displayName: 'Health Connect',
    };
  }

  // Для остальных устройств - Google Fit как fallback
  return {
    name: 'Google Fit',
    package: 'com.google.android.apps.fitness',
    displayName: 'Google Fit',
  };
};

/**
 * Список всех поддерживаемых приложений здоровья для Android
 */
export const getAllHealthApps = (): HealthAppInfo[] => {
  return [
    {
      name: 'Samsung Health',
      package: 'com.samsung.shealth',
      displayName: 'Samsung Health',
    },
    {
      name: 'Mi Health',
      package: 'com.mi.health',
      displayName: 'Mi Health',
    },
    {
      name: 'Huawei Health',
      package: 'com.huawei.health',
      displayName: 'Huawei Health',
    },
    {
      name: 'OnePlus Health',
      package: 'com.oneplus.healthchecker',
      displayName: 'OnePlus Health',
    },
    {
      name: 'HeyTap Health',
      package: 'com.heytap.health',
      displayName: 'HeyTap Health',
    },
    {
      name: 'Vivo Health',
      package: 'com.vivo.health',
      displayName: 'Vivo Health',
    },
    {
      name: 'Health Connect',
      package: 'com.google.android.apps.healthdata',
      displayName: 'Health Connect',
    },
    {
      name: 'Google Fit',
      package: 'com.google.android.apps.fitness',
      displayName: 'Google Fit',
    },
  ];
};

