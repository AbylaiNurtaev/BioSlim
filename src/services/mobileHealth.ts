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

const HEALTH_PERMISSIONS = {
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

type HealthModule = {
  initHealthKit?: (permissions: typeof HEALTH_PERMISSIONS, callback: (error?: string) => void) => void;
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

  if (!Health || !Health.initHealthKit) {
    return null;
  }

  return new Promise((resolve) => {
    Health.initHealthKit(HEALTH_PERMISSIONS, (error: string | undefined) => {
      if (error) {
        console.warn('initHealthKit error:', error);
        resolve(null);
      } else {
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
  const Health = await initHealthKit();

  if (!Health) {
    return {
      success: false,
      error: 'Не удалось подключиться к Apple Health',
    };
  }

  const { startDate, endDate } = createDateRange();
  const baseOptions = { startDate, endDate };

  const [steps, distanceMeters, energy, mindfulMinutes, heartRate] = await Promise.all([
    queryValue(Health.getStepCount, baseOptions),
    queryValue(Health.getDistanceWalkingRunning, baseOptions),
    queryValue(Health.getActiveEnergyBurned, baseOptions),
    Health.getMindfulMinutes
      ? queryValue(Health.getMindfulMinutes, baseOptions)
      : querySamples(Health.getMindfulSamples, baseOptions),
    queryLatestSample(Health.getHeartRateSamples, baseOptions),
  ]);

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

