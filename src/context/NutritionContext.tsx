import React, {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ApiResponse,
  MealType,
  NutritionDailyData,
  NutritionEntry,
  NutritionLogInput,
  NutritionStatsData,
  apiService,
} from '../services/api';
import { useOnboarding } from './OnboardingContext';

interface NutritionContextValue {
  dailyNutrition: Record<string, NutritionDailyData | null | undefined>;
  getNutritionByDate: (date: string, force?: boolean) => Promise<NutritionDailyData | null>;
  addNutritionEntry: (entry: NutritionLogInput) => Promise<ApiResponse<NutritionEntry>>;
  updateNutritionEntry: (
    id: string,
    data: Partial<NutritionLogInput>,
    options?: { date?: string }
  ) => Promise<ApiResponse<NutritionEntry>>;
  deleteNutritionEntry: (
    id: string,
    options?: { date?: string }
  ) => Promise<ApiResponse<{ message?: string }>>;
  getNutritionRange: (
    startDate: string,
    endDate: string
  ) => Promise<ApiResponse<{ count: number; data: NutritionEntry[] }>>;
  getNutritionStats: (
    startDate: string,
    endDate: string
  ) => Promise<ApiResponse<NutritionStatsData>>;
  isLoadingDate: (date: string) => boolean;
  errorByDate: (date: string) => string | null;
  clearNutritionCache: () => void;
  getEntriesForDate: (date: string) => NutritionEntry[];
  findEntry: (date: string, mealType: MealType, mealName?: string) => NutritionEntry | null;
}

const NutritionContext = createContext<NutritionContextValue | undefined>(undefined);

const DEFAULT_MEAL_KEYS: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

interface NutritionProviderProps {
  children: ReactNode;
}

export const NutritionProvider: React.FC<NutritionProviderProps> = ({ children }) => {
  const { authToken, loadAuthToken } = useOnboarding();

  const [dailyNutrition, setDailyNutrition] = useState<
    Record<string, NutritionDailyData | null | undefined>
  >({});
  const [loadingDates, setLoadingDates] = useState<Record<string, boolean>>({});
  const [errorsByDate, setErrorsByDate] = useState<Record<string, string | null>>({});

  const ensureMealStructure = useCallback((data: NutritionDailyData | null): NutritionDailyData | null => {
    if (!data) return null;

    const meals = { ...data.meals } as Record<MealType, NutritionEntry[]>;
    DEFAULT_MEAL_KEYS.forEach((key) => {
      if (!meals[key]) {
        meals[key] = [];
      }
    });

    return {
      ...data,
      meals,
    };
  }, []);

  const getNutritionByDate = useCallback(
    async (date: string, force = false): Promise<NutritionDailyData | null> => {
      // Попытка загрузить токен, если его нет
      let token = authToken;
      if (!token) {
        console.log('NutritionContext: No authToken, attempting to load from storage...');
        token = await loadAuthToken();
        if (!token) {
          console.error('NutritionContext: Failed to load token from storage');
          setErrorsByDate((prev) => ({ ...prev, [date]: 'Требуется авторизация' }));
          return null;
        }
      }

      // Валидация токена
      if (!token || typeof token !== 'string' || token.trim().length === 0) {
        console.error('NutritionContext: Invalid token format');
        setErrorsByDate((prev) => ({ ...prev, [date]: 'Неверный токен авторизации' }));
        return null;
      }

      if (!force && dailyNutrition[date] !== undefined) {
        const cached = dailyNutrition[date];
        return cached ? ensureMealStructure(cached) : null;
      }

      setLoadingDates((prev) => ({ ...prev, [date]: true }));
      setErrorsByDate((prev) => ({ ...prev, [date]: null }));

      try {
        console.log('NutritionContext: Requesting nutrition data for date:', date, 'Token length:', token.length);
        const response = await apiService.getNutritionByDate(token, date);

        if (response.success) {
          const normalized = ensureMealStructure(response.data ?? null);
          setDailyNutrition((prev) => ({ ...prev, [date]: normalized }));
          return normalized;
        }

        const errorMessage = response.error || 'Не удалось загрузить питание за выбранный день';
        setErrorsByDate((prev) => ({ ...prev, [date]: errorMessage }));
        setDailyNutrition((prev) => ({ ...prev, [date]: null }));
      } catch (error: any) {
        console.error('NutritionContext getNutritionByDate error:', error);
        const message = error?.message || 'Ошибка соединения с сервером';
        setErrorsByDate((prev) => ({ ...prev, [date]: message }));
        setDailyNutrition((prev) => ({ ...prev, [date]: null }));
      } finally {
        setLoadingDates((prev) => ({ ...prev, [date]: false }));
      }

      return null;
    },
    [authToken, dailyNutrition, ensureMealStructure, loadAuthToken]
  );

  const refreshDate = useCallback(
    async (date: string | undefined) => {
      if (date) {
        await getNutritionByDate(date, true);
      }
    },
    [getNutritionByDate]
  );

  const addNutritionEntry = useCallback(
    async (entry: NutritionLogInput): Promise<ApiResponse<NutritionEntry>> => {
      if (!authToken) {
        return {
          success: false,
          error: 'Для сохранения блюд необходимо войти в систему',
        };
      }

      const response = await apiService.addNutritionEntry(authToken, entry);

      if (response.success) {
        await refreshDate(entry.date);
      }

      return response;
    },
    [authToken, refreshDate]
  );

  const updateNutritionEntry = useCallback(
    async (
      id: string,
      data: Partial<NutritionLogInput>,
      options?: { date?: string }
    ): Promise<ApiResponse<NutritionEntry>> => {
      if (!authToken) {
        return {
          success: false,
          error: 'Для обновления блюд необходимо войти в систему',
        };
      }

      const response = await apiService.updateNutritionEntry(authToken, id, data);

      if (response.success) {
        const dateToRefresh = options?.date || data.date;
        await refreshDate(dateToRefresh);
      }

      return response;
    },
    [authToken, refreshDate]
  );

  const deleteNutritionEntry = useCallback(
    async (
      id: string,
      options?: { date?: string }
    ): Promise<ApiResponse<{ message?: string }>> => {
      if (!authToken) {
        return {
          success: false,
          error: 'Для удаления блюд необходимо войти в систему',
        };
      }

      const response = await apiService.deleteNutritionEntry(authToken, id);

      if (response.success) {
        await refreshDate(options?.date);
      }

      return response;
    },
    [authToken, refreshDate]
  );

  const getNutritionRange = useCallback(
    async (
      startDate: string,
      endDate: string
    ): Promise<ApiResponse<{ count: number; data: NutritionEntry[] }>> => {
      if (!authToken) {
        return {
          success: false,
          error: 'Требуется авторизация',
        };
      }

      return apiService.getNutritionRange(authToken, startDate, endDate);
    },
    [authToken]
  );

  const getNutritionStats = useCallback(
    async (startDate: string, endDate: string): Promise<ApiResponse<NutritionStatsData>> => {
      if (!authToken) {
        return {
          success: false,
          error: 'Требуется авторизация',
        };
      }

      return apiService.getNutritionStats(authToken, startDate, endDate);
    },
    [authToken]
  );

  const isLoadingDate = useCallback(
    (date: string) => Boolean(loadingDates[date]),
    [loadingDates]
  );

  const errorByDate = useCallback(
    (date: string) => errorsByDate[date] ?? null,
    [errorsByDate]
  );

  const clearNutritionCache = useCallback(() => {
    setDailyNutrition({});
    setErrorsByDate({});
    setLoadingDates({});
  }, []);

  // Загружаем токен при инициализации, если его нет
  useEffect(() => {
    const ensureAuthToken = async () => {
      if (!authToken) {
        console.log('NutritionContext: No authToken, loading from storage...');
        await loadAuthToken();
      }
    };
    ensureAuthToken();
  }, []);

  useEffect(() => {
    if (!authToken) {
      clearNutritionCache();
    }
  }, [authToken, clearNutritionCache]);

  const value = useMemo<NutritionContextValue>(
    () => ({
      dailyNutrition,
      getNutritionByDate,
      addNutritionEntry,
      updateNutritionEntry,
      deleteNutritionEntry,
      getNutritionRange,
      getNutritionStats,
      isLoadingDate,
      errorByDate,
      clearNutritionCache,
      getEntriesForDate: (date: string) => {
        const daily = dailyNutrition[date];
        return daily?.entries ?? [];
      },
      findEntry: (date: string, mealType: MealType, mealName?: string) => {
        const daily = dailyNutrition[date];
        if (!daily?.meals) return null;
        const list = daily.meals[mealType] || [];
        if (!mealName) {
          return list[0] || null;
        }
        const normalizedName = mealName.trim().toLowerCase();
        return (
          list.find((entry) => entry.mealName?.trim().toLowerCase() === normalizedName) || null
        );
      },
    }),
    [
      dailyNutrition,
      getNutritionByDate,
      addNutritionEntry,
      updateNutritionEntry,
      deleteNutritionEntry,
      getNutritionRange,
      getNutritionStats,
      isLoadingDate,
      errorByDate,
      clearNutritionCache,
    ]
  );

  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
};

export const useNutrition = (): NutritionContextValue => {
  const context = useContext(NutritionContext);

  if (!context) {
    throw new Error('useNutrition должен использоваться внутри NutritionProvider');
  }

  return context;
};

