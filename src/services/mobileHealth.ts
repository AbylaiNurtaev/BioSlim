import { Platform } from 'react-native';

export interface HealthSummary {
  steps: number;
  distanceKm: number;
  activeEnergy: number;
  heartRate: number | null;
  mindfulMinutes: number;
  lastSync: string;
}

export interface HealthResult {
  success: boolean;
  data?: HealthSummary;
  error?: string;
}

// Используем константы из react-native-health для правильного запроса разрешений
const getHealthPermissions = (Health: any) => {
  // Пробуем разные варианты структуры констант
  if (Health && Health.Constants && Health.Constants.Permissions) {
    return {
      permissions: {
        read: [
          Health.Constants.Permissions.StepCount,
          Health.Constants.Permissions.DistanceWalkingRunning,
          Health.Constants.Permissions.ActiveEnergyBurned,
          Health.Constants.Permissions.MindfulSession,
          Health.Constants.Permissions.HeartRate,
        ],
        write: [],
      },
    };
  }
  // Альтернативный вариант (без Constants)
  if (Health && Health.Permissions) {
    return {
      permissions: {
        read: [
          Health.Permissions.Steps || Health.Permissions.StepCount,
          Health.Permissions.DistanceWalkingRunning,
          Health.Permissions.ActiveEnergyBurned,
          Health.Permissions.MindfulSession,
          Health.Permissions.HeartRate,
        ],
        write: [],
      },
    };
  }
  // Fallback на строки, если константы недоступны
  return {
    permissions: {
      read: [
        'StepCount',
        'DistanceWalkingRunning',
        'ActiveEnergyBurned',
        'MindfulSession',
        'HeartRate',
      ],
      write: [],
    },
  };
};

type HealthPermissions = {
  permissions: {
    read: string[];
    write: string[];
  };
};

type HealthModule = {
  initHealthKit?: (permissions: HealthPermissions, callback: (error?: string) => void) => void;
  getStepCount?: (options: any, callback: (error: string | null, result?: { value: number }) => void) => void;
  getDistanceWalkingRunning?: (options: any, callback: (error: string | null, result?: { value: number }) => void) => void;
  getActiveEnergyBurned?: (options: any, callback: (error: string | null, result?: { value: number }) => void) => void;
  getMindfulMinutes?: (options: any, callback: (error: string | null, result?: { value: number }) => void) => void;
  getMindfulSamples?: (options: any, callback: (error: string | null, result?: Array<{ value: number }>) => void) => void;
  getHeartRateSamples?: (options: any, callback: (error: string | null, result?: Array<{ value: number }>) => void) => void;
};

let cachedHealthModule: HealthModule | null = null;
let cachedGoogleFit: any = null;

const getHealthModule = (): HealthModule | null => {
  if (cachedHealthModule) {
    return cachedHealthModule;
  }

  try {
    // eslint-disable-next-line global-require,@typescript-eslint/no-var-requires
    cachedHealthModule = require('react-native-health').default;
    return cachedHealthModule;
  } catch (error) {
    console.warn('react-native-health not available:', error);
    return null;
  }
};

const getGoogleFitModule = () => {
  if (cachedGoogleFit) {
    return cachedGoogleFit;
  }

  try {
    // eslint-disable-next-line global-require,@typescript-eslint/no-var-requires
    const googleFitModule = require('react-native-google-fit').default || require('react-native-google-fit');
    cachedGoogleFit = googleFitModule;
    return googleFitModule;
  } catch (error) {
    console.warn('react-native-google-fit not available:', error);
    return null;
  }
};

const initHealthKit = async (): Promise<HealthModule | null> => {
  if (Platform.OS !== 'ios') {
    return null;
  }

  const Health = getHealthModule();

  if (!Health) {
    console.warn('react-native-health module not available');
    return null;
  }

  // Получаем правильные разрешения с использованием констант
  const permissions = getHealthPermissions(Health);

  // Пробуем использовать requestAuthorization, если доступен (более явный способ)
  if (Health.requestAuthorization && typeof Health.requestAuthorization === 'function') {
    try {
      console.log('🔐 Запрашиваем разрешения Apple Health через requestAuthorization...');
      const result = await Health.requestAuthorization(permissions);
      if (result) {
        console.log('✅ Apple Health разрешения получены через requestAuthorization');
        return Health;
      } else {
        console.warn('⚠️ requestAuthorization вернул false, но продолжаем...');
        // Продолжаем, так как разрешения могли быть предоставлены ранее
      }
    } catch (error) {
      console.warn('⚠️ requestAuthorization не сработал, пробуем initHealthKit:', error);
    }
  }

  // Используем initHealthKit как fallback
  if (!Health.initHealthKit) {
    console.warn('initHealthKit not found in react-native-health');
    return null;
  }

  return new Promise((resolve) => {
    console.log('🔐 Запрашиваем разрешения Apple Health через initHealthKit...', permissions);
    Health.initHealthKit(permissions, (error: string | undefined) => {
      if (error) {
        console.warn('❌ initHealthKit error:', error);
        // Проверяем, является ли ошибка отказом в разрешениях
        // Если это просто предупреждение о том, что разрешения уже запрошены, продолжаем
        const errorLower = error.toLowerCase();
        if (errorLower.includes('already') || 
            errorLower.includes('authorized') || 
            errorLower.includes('permission') && !errorLower.includes('denied')) {
          console.log('⚠️ Разрешения уже были запрошены ранее, продолжаем...');
          resolve(Health);
        } else {
          console.error('❌ Не удалось получить разрешения Apple Health:', error);
          resolve(null);
        }
      } else {
        console.log('✅ Apple Health разрешения получены через initHealthKit');
        resolve(Health);
      }
    });
  });
};

const GOOGLE_FIT_SCOPES = [
  'https://www.googleapis.com/auth/fitness.activity.read',
  'https://www.googleapis.com/auth/fitness.location.read',
  'https://www.googleapis.com/auth/fitness.heart_rate.read',
  'https://www.googleapis.com/auth/fitness.blood_pressure.read',
  'https://www.googleapis.com/auth/fitness.body.read',
];

const initGoogleFit = async () => {
  if (Platform.OS !== 'android') {
    return null;
  }

  const GoogleFit = getGoogleFitModule();

  if (!GoogleFit) {
    return null;
  }

  try {
    const authResult = await GoogleFit.authorize({
      scopes: GOOGLE_FIT_SCOPES,
    });

    if (!authResult.success) {
      console.warn('Google Fit authorization failed:', authResult.message);
      return null;
    }

    return GoogleFit;
  } catch (error) {
    console.warn('Google Fit init error:', error);
    return null;
  }
};

const createDateRange = () => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  };
};

const queryValue = <T>(
  fn: ((options: any, cb: (err: string | null, result?: T) => void) => void) | undefined,
  options: any,
  transform: (result?: T) => number = (result?: any) => (result?.value ? Number(result.value) : 0)
): Promise<number> =>
  new Promise((resolve) => {
    if (!fn) {
      resolve(0);
      return;
    }

    fn(options, (error, result) => {
      if (error || !result) {
        resolve(0);
        return;
      }

      try {
        resolve(transform(result));
      } catch (err) {
        console.warn('Apple Health transform error:', err);
        resolve(0);
      }
    });
  });

const querySamples = (
  fn: ((options: any, cb: (err: string | null, result?: Array<{ value: number }>) => void) => void) | undefined,
  options: any
): Promise<number> =>
  new Promise((resolve) => {
    if (!fn) {
      resolve(0);
      return;
    }

    fn(
      {
        ...options,
        limit: options.limit ?? 50,
        ascending: options.ascending ?? false,
      },
      (error, results) => {
        if (error || !results || !results.length) {
          resolve(0);
          return;
        }

        const total = results.reduce((sum, item) => sum + (item.value || 0), 0);
        resolve(total);
      }
    );
  });

const queryLatestSample = (
  fn: ((options: any, cb: (err: string | null, result?: Array<{ value: number }>) => void) => void) | undefined,
  options: any
): Promise<number | null> =>
  new Promise((resolve) => {
    if (!fn) {
      resolve(null);
      return;
    }

    fn(
      {
        ...options,
        limit: 1,
        ascending: false,
      },
      (error, results) => {
        if (error || !results || !results.length) {
          resolve(null);
          return;
        }

        resolve(results[0].value ?? null);
      }
    );
  });

const fetchAppleHealthSummary = async (): Promise<HealthResult> => {
  try {
    const Health = await initHealthKit();

    if (!Health) {
      return {
        success: false,
        error: 'Не удалось подключиться к Apple Health. Проверьте разрешения в настройках приложения.',
      };
    }

    const { startDate, endDate } = createDateRange();
    const baseOptions = { startDate, endDate };

    console.log('📊 Запрашиваем данные Apple Health за период:', { startDate, endDate });

    const [steps, distanceMeters, energy, mindfulMinutes, heartRate] = await Promise.all([
      queryValue(Health.getStepCount, baseOptions),
      queryValue(Health.getDistanceWalkingRunning, baseOptions),
      queryValue(Health.getActiveEnergyBurned, baseOptions),
      Health.getMindfulMinutes
        ? queryValue(Health.getMindfulMinutes, baseOptions)
        : querySamples(Health.getMindfulSamples, baseOptions),
      queryLatestSample(Health.getHeartRateSamples, baseOptions),
    ]);

    console.log('📊 Получены данные Apple Health:', {
      steps,
      distanceKm: distanceMeters / 1000,
      energy,
      mindfulMinutes,
      heartRate,
    });

    // Проверяем, есть ли хотя бы какие-то данные
    const hasData = steps > 0 || distanceMeters > 0 || energy > 0 || mindfulMinutes > 0 || heartRate !== null;

    if (!hasData) {
      console.warn('⚠️ Данные Apple Health пусты. Возможно, нет данных за сегодня или разрешения не предоставлены.');
      return {
        success: false,
        error: 'Нет данных за сегодня. Убедитесь, что разрешения предоставлены и данные записываются в Apple Health.',
      };
    }

    return {
      success: true,
      data: {
        steps: Math.round(steps),
        distanceKm: Number((distanceMeters / 1000).toFixed(2)),
        activeEnergy: Math.round(energy),
        mindfulMinutes: Math.round(mindfulMinutes),
        heartRate: heartRate ? Math.round(heartRate) : null,
        lastSync: new Date().toISOString(),
      },
    };
  } catch (error) {
    console.error('❌ Ошибка при получении данных Apple Health:', error);
    return {
      success: false,
      error: `Ошибка при чтении данных: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`,
    };
  }
};

const sumGoogleFitDailyValues = (samples: any[], valueKey: string) =>
  samples?.reduce((total, item) => {
    if (valueKey === 'steps' && Array.isArray(item.steps)) {
      return (
        total +
        item.steps.reduce((innerSum, stepEntry) => innerSum + Number(stepEntry.value || 0), 0)
      );
    }

    return total + Number(item[valueKey] || 0);
  }, 0) || 0;

const fetchGoogleFitSummary = async (): Promise<HealthResult> => {
  const GoogleFit = await initGoogleFit();

  if (!GoogleFit) {
    return {
      success: false,
      error: 'Не удалось подключиться к Google Fit/Health Connect',
    };
  }

  const { startDate, endDate } = createDateRange();
  const options = {
    startDate,
    endDate,
    bucketUnit: 'DAY',
    bucketInterval: 1,
  };

  try {
    const [stepsSamples, distanceSamples, calorieSamples, heartRateSamples] = await Promise.all([
      GoogleFit.getDailyStepCountSamples(options),
      GoogleFit.getDailyDistanceSamples(options),
      GoogleFit.getDailyCalorieSamples(options),
      GoogleFit.getHeartRateSamples({ startDate, endDate }),
    ]);

    const steps = sumGoogleFitDailyValues(stepsSamples, 'steps');
    const distanceMeters = sumGoogleFitDailyValues(distanceSamples, 'distance');
    const activeEnergy = sumGoogleFitDailyValues(calorieSamples, 'calorie');

    const heartRate =
      heartRateSamples && heartRateSamples.length
        ? Math.round(
            heartRateSamples.reduce((sum: number, item: any) => sum + Number(item.value || 0), 0) /
              heartRateSamples.length
          )
        : null;

    return {
      success: true,
      data: {
        steps: Math.round(steps),
        distanceKm: Number((distanceMeters / 1000).toFixed(2)),
        activeEnergy: Math.round(activeEnergy),
        mindfulMinutes: 0,
        heartRate,
        lastSync: new Date().toISOString(),
      },
    };
  } catch (error) {
    console.warn('Google Fit fetch error:', error);
    return {
      success: false,
      error: 'Ошибка при чтении данных из Google Fit',
    };
  }
};

export const fetchHealthSummary = async (): Promise<HealthResult> => {
  if (Platform.OS === 'ios') {
    return fetchAppleHealthSummary();
  }

  if (Platform.OS === 'android') {
    return fetchGoogleFitSummary();
  }

  return {
    success: false,
    error: 'Системный трекер здоровья недоступен на этой платформе',
  };
};

