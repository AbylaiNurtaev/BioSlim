import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Platform, Image, Linking, Alert, Modal, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Coffee, UtensilsCrossed, Apple, Moon, X } from 'lucide-react-native';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService, MealType, NutritionEntry, WellnessLog } from '../services/api';
import { useNutrition } from '../context/NutritionContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { fetchHealthSummary, HealthSummary } from '../services/mobileHealth';
import { useLanguage } from '../context/LanguageContext';
import {
  CalendarWeek,
  WaterCard,
  WaterModal,
  SleepStressCard,
  SleepStressModal,
  HealthCard,
  TipsCard,
  CaloriesChart,
  WellnessCharts,
} from '../components/notes';
import Fireworks from '../components/notes/Fireworks';
import { DailyCaloriesData } from '../services/api';
import { getDeviceHealthApp, getAllHealthApps } from '../utils/deviceHealth';

const areDailyCaloriesEqual = (a: DailyCaloriesData[], b: DailyCaloriesData[]) =>
  a.length === b.length &&
  a.every((item, index) => {
    const other = b[index];
    return other && item.date === other.date && item.totalCalories === other.totalCalories;
  });

const NotesScreen = ({ navigation }: any) => {
  const { authToken, userProfile, loadAuthToken } = useOnboarding();
  const { getNutritionByDate, dailyNutrition, isLoadingDate, errorByDate } = useNutrition();
  const { t, language } = useLanguage();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [waterIntake, setWaterIntake] = useState(0); // миллилитры - начинаем с 0
  const [waterGoal, setWaterGoal] = useState<number>(() => {
    const profileWater = userProfile?.dailyWaterMl;
    const parsed = Number(profileWater);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 2500; // цель в миллилитрах
  });
  const [isLoadingWater, setIsLoadingWater] = useState(true); // состояние загрузки
  const [hasWorkout, setHasWorkout] = useState(true);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [tempWaterIntake, setTempWaterIntake] = useState(0);
  const [showSleepStressModal, setShowSleepStressModal] = useState(false);
  // Дефолтные значения: 7 часов сна, стресс 3
  // В модальном окне используется convertQualityToHours: hours = 1 + (quality / 10) * 11
  // Для 7 часов: quality = ((7 - 1) / 11) * 10 = 5.45 ≈ 5.5
  // Но в convertSleepHoursToQuality используется другая формула: value = ((hours - 4) / 6) * 10
  // Для 7 часов: value = ((7 - 4) / 6) * 10 = 5
  // Используем значение, которое даст 7 часов в модальном окне: 5.5
  const [tempSleepQuality, setTempSleepQuality] = useState(5.5); // 7 часов (через convertQualityToHours)
  const [tempSleepHours, setTempSleepHours] = useState(7);
  const [tempStressLevel, setTempStressLevel] = useState(3); // стресс 3
  const [showFireworks, setShowFireworks] = useState(false);
  const waterAnimValue = useRef(new Animated.Value(0)).current;
  const waveAnim = useRef(new Animated.Value(0)).current;
  const [wavePhase, setWavePhase] = useState(0);
  const waveIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [wellnessData, setWellnessData] = useState<WellnessLog | null>(null);
  const [isLoadingWellness, setIsLoadingWellness] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [wellnessDataCache, setWellnessDataCache] = useState<Record<string, WellnessLog | null>>({});
  const [expandedMealIds, setExpandedMealIds] = useState<Set<string>>(new Set());
  const [healthSummary, setHealthSummary] = useState<HealthSummary | null>(null);
  const [isLoadingHealth, setIsLoadingHealth] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [dailyCalories, setDailyCalories] = useState<DailyCaloriesData[]>([]);
  const [isLoadingCalories, setIsLoadingCalories] = useState(true);
  const [wellnessRefreshTrigger, setWellnessRefreshTrigger] = useState(0); // Триггер для обновления графиков
  const [showMealTypeModal, setShowMealTypeModal] = useState(false); // Модальное окно выбора типа еды

  const dateKey = useMemo(() => formatDateForAPI(selectedDate), [selectedDate]);
  
  // Проверяем, является ли выбранная дата прошлой (не сегодня)
  const isPastDate = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    return selected < today;
  }, [selectedDate]);

  // Определяем цвет кнопки в зависимости от пола пользователя
  const buttonColors = useMemo(() => {
    const gender = userProfile?.gender || 'male';
    const isFemale = gender === 'female' || gender === 'женский';
    return isFemale 
      ? ['#EC4899', '#DB2777'] as [string, string] // Розовый градиент для женщин
      : ['#F97316', '#EA580C'] as [string, string]; // Оранжевый градиент для мужчин
  }, [userProfile?.gender]);

  const getWeekDates = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Сбрасываем время для корректного сравнения
    const todayDayOfWeek = today.getDay(); // 0 = воскресенье, 1 = понедельник, ..., 6 = суббота
    
    // Если сегодня воскресенье, показываем предыдущую неделю (с прошлого понедельника)
    // Иначе показываем текущую неделю (с этого понедельника)
    let startDate = new Date(today);
    if (todayDayOfWeek === 0) {
      // Воскресенье - показываем неделю с прошлого понедельника (6 дней назад)
      startDate.setDate(today.getDate() - 6);
    } else {
      // Понедельник или позже - показываем неделю с этого понедельника
      const daysFromMonday = todayDayOfWeek - 1;
      startDate.setDate(today.getDate() - daysFromMonday);
    }
    startDate.setHours(0, 0, 0, 0);
    
    const dates = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      date.setHours(0, 0, 0, 0);
      return date;
    });
    return dates.map((d) => formatDateForAPI(d));
  }, []);

  const nutritionDataForDate = dailyNutrition[dateKey] ?? null;
  const isLoadingNutrition = isInitialLoad || isLoadingDate(dateKey);
  const nutritionError = errorByDate(dateKey);

  const nutritionTotals = nutritionDataForDate?.totals;

  const nutritionTargets = useMemo(
    () => ({
      calories: userProfile?.dailyCalories ? Number(userProfile.dailyCalories) : 2000,
      protein: userProfile?.dailyProteins ? Number(userProfile.dailyProteins) : 120,
      fats: userProfile?.dailyFats ? Number(userProfile.dailyFats) : 67,
      carbs: userProfile?.dailyCarbs ? Number(userProfile.dailyCarbs) : 250,
    }),
    [userProfile]
  );

  const totalNutrition = {
    calories: nutritionTotals?.calories ?? 0,
    target: nutritionTargets.calories,
    protein: nutritionTotals?.protein ?? 0,
    fats: nutritionTotals?.fat ?? 0,
    carbs: nutritionTotals?.carbs ?? 0,
  };

  const isHealthPlatformSupported = Platform.OS === 'ios' || Platform.OS === 'android';
  const healthPlatformName =
    Platform.OS === 'ios' ? (t('notes.health.title') as string) : Platform.OS === 'android' ? (t('notes.health.titleAndroid') as string) : 'Health';
  const formatNumber = (value: number) => new Intl.NumberFormat('ru-RU').format(value);
  const formatDecimal = (value: number, fraction = 1) =>
    value.toLocaleString('ru-RU', { minimumFractionDigits: fraction, maximumFractionDigits: fraction });
  const formatSyncTime = (timestamp?: string) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  };

  const syncAppleHealth = useCallback(async () => {
    setIsLoadingHealth(true);
    setHealthError(null);

    if (!isHealthPlatformSupported) {
      setHealthSummary(null);
      setHealthError(t('notes.health.errors.platformNotAvailable').replace('{platform}', healthPlatformName));
      setIsLoadingHealth(false);
      return;
    }

    const result = await fetchHealthSummary();

    if (result.success && result.data) {
      setHealthSummary(result.data);
      setHealthError(null);
    } else {
      setHealthSummary(null);
      setHealthError(result.error || t('notes.health.errors.failedToGetData').replace('{platform}', healthPlatformName));
    }
    
    setIsLoadingHealth(false);
  }, [isHealthPlatformSupported, healthPlatformName]);

  const connectHealthPlatform = useCallback(async () => {
    if (Platform.OS === 'ios') {
      // Для iOS ведем на страницу подключения Apple Health
      navigation.navigate('WorkoutSurvey1', { fromNotes: true });
    } else if (Platform.OS === 'android') {
      // Для Android определяем основное приложение здоровья устройства
      const primaryHealthApp = getDeviceHealthApp();
      const allHealthApps = getAllHealthApps();

      console.log('🏥 Попытка подключения к:', primaryHealthApp.displayName);

      // Пытаемся открыть основное приложение здоровья для устройства
      let opened = false;

      // Сначала пробуем основное приложение
      try {
        const intentUrl = `intent://#Intent;package=${primaryHealthApp.package};scheme=https;end`;
        const canOpen = await Linking.canOpenURL(intentUrl);
        if (canOpen) {
          await Linking.openURL(intentUrl);
          opened = true;
          console.log('✅ Успешно открыто:', primaryHealthApp.displayName);
        }
      } catch (error) {
        console.log(`❌ Не удалось открыть ${primaryHealthApp.displayName}:`, error);
      }

      // Если не удалось, пробуем другие варианты
      if (!opened) {
        for (const app of allHealthApps) {
          if (app.package === primaryHealthApp.package) continue; // Уже пробовали

          try {
            const intentUrl = `intent://#Intent;package=${app.package};scheme=https;end`;
            const canOpen = await Linking.canOpenURL(intentUrl);
            if (canOpen) {
              await Linking.openURL(intentUrl);
              opened = true;
              console.log('✅ Успешно открыто (альтернатива):', app.displayName);
              break;
            }
          } catch (error) {
            console.log(`❌ Не удалось открыть ${app.displayName}:`, error);
          }
        }
      }

      // Если ничего не получилось, показываем сообщение
      if (!opened) {
        Alert.alert(
          t('notes.health.connect') as string || 'Приложение здоровья',
          `Не удалось открыть ${primaryHealthApp.displayName}. Убедитесь, что приложение установлено на вашем устройстве.`
        );
      }
    }
  }, [navigation, t]);

  useEffect(() => {
    syncAppleHealth();
  }, [syncAppleHealth]);

  // Обновляем цель по воде из профиля, чтобы не использовать хардкод
  useEffect(() => {
    const profileWater = userProfile?.dailyWaterMl;
    const parsed = Number(profileWater);
    if (Number.isFinite(parsed) && parsed > 0) {
      setWaterGoal(parsed);
    } else if (profileWater === undefined || profileWater === null) {
      setWaterGoal(2500);
    }
  }, [userProfile?.dailyWaterMl]);

  // Загружаем гидратацию при смене даты
  useEffect(() => {
    const loadHydrationForDate = async () => {
      if (!authToken) {
        setIsLoadingWater(false);
        return;
      }

      setIsLoadingWater(true);
      try {
        const dateStr = formatDateForAPI(selectedDate);
        console.log('🔵 Загружаем гидратацию для даты:', dateStr);
        const hydrationResult = await apiService.getHydrationDaily(authToken, dateStr);
        
        console.log('🔵 Ответ API гидратации:', JSON.stringify(hydrationResult, null, 2));
        
        if (hydrationResult.success && hydrationResult.data) {
          // Бэкенд возвращает: { success: true, data: { totalWaterMl: 1250, userId: "...", date: "2025-12-24" } }
          const actualData = (hydrationResult.data as any).data || hydrationResult.data;
          const totalMl = actualData.totalWaterMl || 0;
          console.log('✅ Установлено значение воды:', totalMl, 'мл');
          setWaterIntake(totalMl);
          setTempWaterIntake(totalMl);
        } else {
          console.log('⚠️ Нет данных о гидратации, устанавливаем 0');
          // Если данных нет, устанавливаем 0
          setWaterIntake(0);
          setTempWaterIntake(0);
        }
      } catch (error) {
        console.error('❌ Ошибка загрузки гидратации для даты:', error);
        // При ошибке тоже устанавливаем 0
        setWaterIntake(0);
        setTempWaterIntake(0);
      } finally {
        setIsLoadingWater(false);
      }
    };

    loadHydrationForDate();
  }, [authToken, selectedDate]);

  useEffect(() => {
    return () => {
      if (waveIntervalRef.current) {
        clearInterval(waveIntervalRef.current);
      }
    };
  }, []);

  const MEAL_CONFIG: Array<{ type: MealType; label: string; emoji: string }> = useMemo(
    () => [
      { type: 'breakfast', label: t('notes.meals.breakfast'), emoji: '🌅' },
      { type: 'lunch', label: t('notes.meals.lunch'), emoji: '☀️' },
      { type: 'snack', label: t('notes.meals.snack'), emoji: '🍎' },
      { type: 'dinner', label: t('notes.meals.dinner'), emoji: '🌙' },
    ],
    [t]
  );

  const mealIcons: Record<MealType, any> = {
    breakfast: require('../../assets/icons/morning.png'),
    lunch: require('../../assets/icons/lunchtime.png'),
    snack: require('../../assets/icons/perekus.png'),
    dinner: require('../../assets/icons/night.png'),
  };

  const loadDailyCalories = useCallback(async (silent = false) => {
    if (!authToken) return;

    if (!silent) {
      setIsLoadingCalories(true);
    }

    try {
      const result = await apiService.getDailyCalories(authToken, 10);

      if (result.success && result.data) {
        const nextData = result.data;
        setDailyCalories((prev) => (areDailyCaloriesEqual(prev, nextData) ? prev : nextData));
      } else {
        setDailyCalories((prev) => (prev.length === 0 ? prev : []));
      }
    } catch (error) {
      console.error('Error loading daily calories:', error);
      setDailyCalories([]);
    } finally {
      if (!silent) {
        setIsLoadingCalories(false);
      }
    }
  }, [authToken]);

  // Загружаем токен при инициализации, если его нет
  useEffect(() => {
    const ensureAuthToken = async () => {
      if (!authToken) {
        console.log('No authToken in context, loading from storage...');
        const loadedToken = await loadAuthToken();
        console.log('Token loaded:', !!loadedToken, 'Length:', loadedToken?.length || 0);
      }
    };
    ensureAuthToken();
  }, []);

  // Загружаем данные калорий при первой загрузке
  useEffect(() => {
    if (authToken && isInitialLoad) {
      loadDailyCalories();
    }
  }, [authToken, isInitialLoad, loadDailyCalories]);

  // Загружаем все данные для недели при первом входе
  useEffect(() => {
    const loadAllWeekData = async () => {
      if (!authToken || !isInitialLoad) return;

      setIsInitialLoad(false);

      // Загружаем питание для всех дней недели параллельно + сегодняшний день
      const todayKey = formatDateForAPI(new Date());
      const nutritionPromises = [
        ...getWeekDates.map((date) => getNutritionByDate(date)),
        getNutritionByDate(todayKey), // Убеждаемся, что данные за сегодня загружены
      ];
      await Promise.all(nutritionPromises);

      // Загружаем wellness данные для всех дней недели параллельно
      const wellnessPromises = getWeekDates.map(async (date) => {
        try {
          const result = await apiService.getWellnessByDate(authToken, date);
          if (result.success && result.data) {
            // Обрабатываем разные структуры ответа
            const wellnessLog = (result.data as any)?.data || result.data;
            if (wellnessLog && wellnessLog.sleepHours && wellnessLog.stressLevel) {
              return { date, data: wellnessLog as WellnessLog };
            }
          }
          return { date, data: null };
        } catch (error) {
          console.error(`Error loading wellness for ${date}:`, error);
          return { date, data: null };
        }
      });

      const wellnessResults = await Promise.all(wellnessPromises);
      const cache: Record<string, WellnessLog | null> = {};
      wellnessResults.forEach(({ date, data }) => {
        cache[date] = data;
      });
      setWellnessDataCache(cache);
    };

    if (isInitialLoad) {
      loadAllWeekData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken, isInitialLoad]);

  // Обновляем wellness данные для выбранной даты из кэша
  useEffect(() => {
    if (wellnessDataCache[dateKey] !== undefined) {
      const cachedData = wellnessDataCache[dateKey];
      setWellnessData(cachedData);
      setIsLoadingWellness(false);
      
      // Преобразуем данные из кэша в формат 0-10 и устанавливаем в temp значения
      if (cachedData && cachedData.sleepHours && cachedData.stressLevel) {
        const sleepQuality = convertSleepHoursToQuality(cachedData.sleepHours);
        const stressLevel = convertStressLevelToValue(cachedData.stressLevel);
        const parsedHours = parseFloat(cachedData.sleepHours);
        setTempSleepQuality(sleepQuality);
        setTempSleepHours(!isNaN(parsedHours) ? Math.round(parsedHours * 10) / 10 : 7);
        setTempStressLevel(stressLevel);
      } else {
        // Сбрасываем значения на дефолтные если данных нет (7 часов сна, стресс 3)
        setTempSleepQuality(5.5); // 7 часов через convertQualityToHours
        setTempSleepHours(7);
        setTempStressLevel(3);
      }
    } else if (!isInitialLoad && authToken) {
      // Если данных нет в кэше, загружаем только для выбранной даты
      loadWellnessData();
    }
  }, [dateKey, wellnessDataCache, isInitialLoad, authToken]);

  // Обновляем питание при изменении даты (но только если данных еще нет)
  useEffect(() => {
    if (!isInitialLoad && dailyNutrition[dateKey] === undefined) {
      getNutritionByDate(dateKey);
    }
  }, [selectedDate, dateKey, getNutritionByDate, isInitialLoad, dailyNutrition]);


  // Перезагружаем данные при возврате на экран (только для текущей даты)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (!isInitialLoad) {
        // Загружаем данные велнеса только если их нет в кэше, чтобы избежать лишних перерисовок
        if (!wellnessDataCache[dateKey]) {
          loadWellnessData();
        }
        
        // Питание загружаем только если его нет, либо оно еще грузится
        if (dailyNutrition[dateKey] === undefined) {
          getNutritionByDate(dateKey); 
        }
        
        // Обновляем график калорий в фоновом режиме (бесшумно)
        loadDailyCalories(true);
        
        // Синхронизируем данные Health при возврате (например, после подключения)
        syncAppleHealth();
        // Обновляем графики при возврате на экран (это вызовет обновление графиков внутри WellnessCharts)
        setWellnessRefreshTrigger(prev => prev + 1);
      }
    });

    return unsubscribe;
  }, [navigation, dateKey, getNutritionByDate, isInitialLoad, syncAppleHealth, wellnessDataCache, dailyNutrition, loadDailyCalories]);

  function formatDateForAPI(date: Date) {
    // Используем локальные методы вместо toISOString(), чтобы избежать проблем с часовыми поясами
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Преобразование значений для API
  const convertStressLevelToAPI = (value: number): number => {
    const normalized = Math.max(0, Math.min(10, value));
    return Math.round(normalized);
  };

  // Преобразование данных из API в формат 0-10
  const convertSleepHoursToQuality = (sleepHours: string): number => {
    const hours = parseFloat(sleepHours);
    if (isNaN(hours)) return 5.5;
    const value = ((hours - 1) / 11) * 10;
    return Math.round(Math.max(0, Math.min(10, value)));
  };

  const convertStressLevelToValue = (stressLevel: string | number): number => {
    const parsed =
      typeof stressLevel === 'number' ? stressLevel : parseFloat(stressLevel || '');
    if (Number.isNaN(parsed)) return 0;
    const clamped = Math.max(0, Math.min(10, parsed));
    return Math.round(clamped);
  };

  const loadWellnessData = async () => {
    // Показываем индикатор загрузки только если данных для этой даты еще нет в кэше
    if (!wellnessDataCache[dateKey]) {
      setIsLoadingWellness(true);
    }
    
    try {
      console.log('Loading wellness data for date:', dateKey);
      
      // Попытка загрузить токен, если его нет
      let token = authToken;
      if (!token) {
        console.log('NotesScreen: No authToken, attempting to load from storage...');
        token = await loadAuthToken();
        if (!token) {
          console.error('❌ NotesScreen: Failed to load token from storage');
          setWellnessData(null);
          setWellnessDataCache((prev) => ({ ...prev, [dateKey]: null }));
          setIsLoadingWellness(false);
          return;
        }
      }

      // Валидация токена
      if (!token || typeof token !== 'string' || token.trim().length === 0) {
        console.error('❌ NotesScreen: Invalid token format');
        setWellnessData(null);
        setWellnessDataCache((prev) => ({ ...prev, [dateKey]: null }));
        setIsLoadingWellness(false);
        return;
      }

      console.log('✅ NotesScreen: Token validated, length:', token.length);
      
      const result = await apiService.getWellnessByDate(token, dateKey);

      console.log('Wellness API result:', JSON.stringify(result, null, 2));

      if (result.success && result.data) {
        // Проверяем разные возможные структуры ответа
        const wellnessLog = (result.data as any)?.data || result.data;
        
          if (wellnessLog && wellnessLog.sleepHours && wellnessLog.stressLevel) {
          console.log('Wellness data loaded:', wellnessLog);
          setWellnessData(wellnessLog);
          setWellnessDataCache((prev) => ({ ...prev, [dateKey]: wellnessLog }));
          
          // Преобразуем данные из API в формат 0-10 и устанавливаем в temp значения
          const sleepQuality = convertSleepHoursToQuality(wellnessLog.sleepHours);
          const stressLevel = convertStressLevelToValue(wellnessLog.stressLevel);
          setTempSleepQuality(sleepQuality);
          setTempStressLevel(stressLevel);
            const parsedSyncHours = parseFloat(wellnessLog.sleepHours);
            setTempSleepHours(!isNaN(parsedSyncHours) ? Math.round(parsedSyncHours * 10) / 10 : 7);
        } else {
          console.log('No wellness data for this date or invalid structure');
          setWellnessData(null);
          setWellnessDataCache((prev) => ({ ...prev, [dateKey]: null }));
          // Сбрасываем значения на дефолтные (7 часов сна, стресс 3)
          setTempSleepQuality(5.5); // 7 часов через convertQualityToHours
          setTempStressLevel(3);
            setTempSleepHours(7);
        }
      } else {
        // Обработка ошибок, включая 403
        if (result.error || (result as any).status === 403) {
          console.log('API request failed or forbidden (403):', result.error || 'Forbidden');
          // 403 может означать, что данных нет для этой даты - это нормально
        } else {
          console.log('API request failed:', result);
        }
        setWellnessData(null);
        setWellnessDataCache((prev) => ({ ...prev, [dateKey]: null }));
        // Сбрасываем значения на дефолтные
        setTempSleepQuality(7);
        setTempStressLevel(3);
        setTempSleepHours(7);
      }
    } catch (error) {
      console.error('Error loading wellness data:', error);
      setWellnessData(null);
      setWellnessDataCache((prev) => ({ ...prev, [dateKey]: null }));
      // Сбрасываем значения на дефолтные
      setTempSleepQuality(7);
      setTempStressLevel(3);
      setTempSleepHours(7);
    } finally {
      setIsLoadingWellness(false);
    }
  };

  const getWellnessDisplay = () => {
    if (isLoadingWellness && isInitialLoad) {
      return { text: t('notes.loading'), emoji: '⏳', color: COLORS.textLight, hasData: false };
    }

    // Проверяем наличие данных в wellnessData или кэше
    const hasDataFromAPI = !!(wellnessData && wellnessData.sleepHours && wellnessData.stressLevel);
    
    // Показываем данные ТОЛЬКО если они реально есть из API
    // НЕ показываем дефолтные значения как "отмеченные"
    if (hasDataFromAPI) {
      // Определяем эмодзи и текст на основе значений 0-10
      const getSleepEmoji = (value: number) => {
        if (value >= 9) return '🌟';
        if (value >= 7) return '😴';
        if (value >= 5) return '😊';
        if (value >= 3) return '😐';
        if (value >= 1) return '😕';
        return '😫';
      };
      
      const getSleepLabel = (value: number) => {
        if (value >= 9) return t('notes.wellnessLabels.sleep.perfect');
        if (value >= 7) return t('notes.wellnessLabels.sleep.excellent');
        if (value >= 5) return t('notes.wellnessLabels.sleep.good');
        if (value >= 3) return t('notes.wellnessLabels.sleep.average');
        if (value >= 1) return t('notes.wellnessLabels.sleep.bad');
        return t('notes.wellnessLabels.sleep.terrible');
      };
      
      const getStressLabel = (value: number) => {
        if (value >= 9) return t('notes.wellnessLabels.stress.panic');
        if (value >= 7) return t('notes.wellnessLabels.stress.stress');
        if (value >= 5) return t('notes.wellnessLabels.stress.tense');
        if (value >= 3) return t('notes.wellnessLabels.stress.normal');
        if (value >= 1) return t('notes.wellnessLabels.stress.relaxed');
        return t('notes.wellnessLabels.stress.calm');
      };
      
      return {
        text: `${getSleepLabel(tempSleepQuality)} • ${getStressLabel(tempStressLevel)}`,
        emoji: getSleepEmoji(tempSleepQuality),
        color: COLORS.text,
        hasData: true,
      };
    }

    // Если данных нет из API - показываем placeholder
    return { text: t('notes.sleepStressClickToRate'), emoji: '😴', color: COLORS.textLight, hasData: false };
  };

  const CalendarDay = ({ date, dayLabel, index }: { date: Date; dayLabel: string; index: number }) => {
    const isToday = date.toDateString() === new Date().toDateString();
    const isSelected = date.toDateString() === selectedDate.toDateString();
    const animatedValue = useRef(new Animated.Value(isSelected ? 1 : 0)).current;

    useEffect(() => {
      Animated.timing(animatedValue, {
        toValue: isSelected ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }, [isSelected]);

    // Сегодняшний день всегда остаётся с цветом COLORS.primary (#414D54)
    // Выбранный день (не сегодняшний) получает похожий цвет, но посветлее (#B0BEC5)
    const backgroundColor = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: isToday 
        ? [COLORS.primary, COLORS.primary] // Сегодня: всегда тёмно-серый
        : ['#F5F5F5', '#B0BEC5'], // Обычный: светло-серый -> светло-серый (похож на primary, но светлее)
    });

    const labelColor = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: isToday
        ? ['#FFFFFF', '#FFFFFF'] // Сегодня: всегда белый
        : [COLORS.textLight, '#546E7A'], // Обычный: серый -> тёмно-серый при выборе
    });

    const dateColor = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: isToday
        ? ['#FFFFFF', '#FFFFFF'] // Сегодня: всегда белый
        : [COLORS.text, '#37474F'], // Обычный: тёмно-серый -> ещё темнее при выборе
    });

    return (
      <TouchableOpacity
        onPress={() => setSelectedDate(date)}
        activeOpacity={0.7}
      >
        <Animated.View
          style={[
            styles.dayItem,
            {
              backgroundColor,
            },
          ]}
        >
          <Animated.Text style={[styles.dayLabel, { color: labelColor }]}>
            {dayLabel}
          </Animated.Text>
          <Animated.Text style={[styles.dateText, { color: dateColor }]}>
            {date.getDate()}
          </Animated.Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const getTipText = () => {
    let tipText = t('notes.tipDefault');

    if (wellnessData && wellnessData.sleepHours && wellnessData.stressLevel !== undefined) {
      const sleep = parseFloat(wellnessData.sleepHours);
      const stress = convertStressLevelToValue(wellnessData.stressLevel);

      if (!isNaN(sleep) && !Number.isNaN(stress)) {
        if (sleep < 6 && stress >= 7) {
          tipText = t('notes.tipLowSleepStress');
        } else if (sleep < 7) {
          tipText = t('notes.tipSleep');
        } else if (stress >= 7) {
          tipText = t('notes.tipStress');
        } else if (sleep >= 7 && stress <= 3) {
          tipText = t('notes.tipGreat');
        } else {
          tipText = t('notes.tipGood');
        }
      }
    }

    return tipText;
  };


  const renderNutritionCard = () => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t('notes.nutritionSummary')}</Text>
      </View>

      {isLoadingNutrition ? (
        <View>
          <View style={styles.caloriesMain}>
            <SkeletonLoader width={80} height={12} style={{ marginBottom: 8 }} />
            <SkeletonLoader width={120} height={32} style={{ marginBottom: 12 }} />
            <SkeletonLoader width="100%" height={8} borderRadius={4} style={{ marginBottom: 8 }} />
            <SkeletonLoader width={150} height={12} />
          </View>
          <View style={styles.macrosRow}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={styles.macroItem}>
                <SkeletonLoader width={50} height={12} style={{ marginBottom: 4 }} />
                <SkeletonLoader width={40} height={18} style={{ marginBottom: 4 }} />
                <SkeletonLoader width={60} height={10} />
              </View>
            ))}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.caloriesMain}>
            <Text style={styles.caloriesLabel}>{t('notes.calories')}</Text>
            <View style={styles.caloriesRow}>
              <Text style={styles.caloriesValue}>{Math.round(totalNutrition.calories)}</Text>
              <Text style={styles.caloriesTarget}> / {nutritionTargets.calories}</Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min(100, totalNutrition.target ? (totalNutrition.calories / totalNutrition.target) * 100 : 0)}%` },
                ]}
              />
            </View>
            {nutritionError ? (
              <Text style={styles.nutritionError}>{nutritionError}</Text>
            ) : !nutritionDataForDate || (nutritionDataForDate?.entries?.length ?? 0) === 0 ? (
              <Text style={styles.nutritionPlaceholder}>
                {t('notes.addMeal')}
              </Text>
            ) : (
              <Text style={styles.nutritionHint}>{t('notes.totalPerDay')}: {Math.round(nutritionTotals?.grams ?? 0)} {t('notes.gramsUnit')}</Text>
            )}
          </View>

          <View style={styles.macrosRow}>
            <View style={styles.macroItem}>
              <Text style={styles.macroLabel}>{t('notes.proteins')}</Text>
              <Text style={styles.macroValue}>{Math.round(totalNutrition.protein)}{t('notes.gramsUnit')}</Text>
              <Text style={styles.macroTarget}>из {nutritionTargets.protein}{t('notes.gramsUnit')}</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroLabel}>{t('notes.fats')}</Text>
              <Text style={styles.macroValue}>{Math.round(totalNutrition.fats)}{t('notes.gramsUnit')}</Text>
              <Text style={styles.macroTarget}>из {nutritionTargets.fats}{t('notes.gramsUnit')}</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroLabel}>{t('notes.carbs')}</Text>
              <Text style={styles.macroValue}>{Math.round(totalNutrition.carbs)}{t('notes.gramsUnit')}</Text>
              <Text style={styles.macroTarget}>из {nutritionTargets.carbs}{t('notes.gramsUnit')}</Text>
            </View>
          </View>
        </>
      )}
    </View>
  );

  const renderNutritionMeals = () => (
    <View style={[styles.card, styles.mealsCard]}>
      <View style={styles.mealsCardHeader}>
        <Text style={styles.cardTitle}>{t('notes.whatYouAte')}</Text>
        {!isLoadingNutrition && nutritionDataForDate && (nutritionDataForDate.entries?.length ?? 0) > 0 && (
          <TouchableOpacity
            style={styles.viewMoreButton}
            onPress={() => {
              // Всегда переходим на сегодняшнюю дату, а не на выбранную
              const todayKey = formatDateForAPI(new Date());
              navigation.navigate('Main', { screen: 'Nutrition', params: { targetDate: todayKey } });
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.viewMoreText}>{t('notes.openInNutrition')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoadingNutrition ? (
        <View>
          {[1, 2].map((i) => (
            <View key={i} style={styles.mealPreviewBlock}>
              <View style={styles.mealPreviewHeader}>
                <SkeletonLoader width={26} height={26} borderRadius={13} />
                <SkeletonLoader width={80} height={16} style={{ marginLeft: 10 }} />
                <View style={{ flex: 1 }} />
                <SkeletonLoader width={60} height={14} />
              </View>
              <View style={styles.mealPreviewRow}>
                <View style={styles.mealPreviewInfo}>
                  <SkeletonLoader width={180} height={15} style={{ marginBottom: 6 }} />
                  <SkeletonLoader width={220} height={12} style={{ marginBottom: 4 }} />
                  <SkeletonLoader width={150} height={12} />
                </View>
                <SkeletonLoader width={50} height={14} />
              </View>
            </View>
          ))}
        </View>
      ) : nutritionError ? (
        <Text style={styles.nutritionError}>{nutritionError}</Text>
      ) : !nutritionDataForDate || (nutritionDataForDate.entries?.length ?? 0) === 0 ? (
        <Text style={styles.mealEmptyText}>{t('notes.addMealEmpty')}</Text>
      ) : (
        MEAL_CONFIG.map((config) => {
          const entries: NutritionEntry[] = nutritionDataForDate?.meals?.[config.type] || [];
          if (entries.length === 0) {
            return null;
          }

          return (
            <View key={config.type} style={styles.mealPreviewBlock}>
              <View style={styles.mealPreviewHeader}>
                <Image source={mealIcons[config.type]} style={[styles.mealIcon, config.type === 'lunch' && styles.mealIconLunch]} />
                <Text style={styles.mealPreviewTitle}>{config.label}</Text>
                <Text style={styles.mealPreviewSummary}>
                  {Math.round(
                    entries.reduce((sum, item) => sum + (item.calories || 0), 0)
                  )} {t('notes.caloriesChart.kcal')}
                </Text>
              </View>

              {entries.slice(0, 2).map((item, index) => {
                const mealId = item._id || `${config.type}-${index}`;
                const isExpanded = expandedMealIds.has(mealId);
                
                return (
                  <View key={mealId} style={styles.mealPreviewRow}>
                    <View style={styles.mealPreviewInfo}>
                      <TouchableOpacity
                        onPress={() => {
                          const newExpanded = new Set(expandedMealIds);
                          if (isExpanded) {
                            newExpanded.delete(mealId);
                          } else {
                            newExpanded.add(mealId);
                          }
                          setExpandedMealIds(newExpanded);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text 
                          style={styles.mealPreviewName} 
                          numberOfLines={isExpanded ? undefined : 1} 
                          ellipsizeMode="tail"
                        >
                          {item.mealName}
                        </Text>
                      </TouchableOpacity>
                      <Text style={styles.mealPreviewMeta}>
                        {Math.round(item.grams ?? 0)} {t('notes.gramsUnit')} • 🥩 {Math.round(item.protein ?? 0)}{t('notes.gramsUnit')} • 🥑 {Math.round(item.fat ?? 0)}{t('notes.gramsUnit')} • 🍞 {Math.round(item.carbs ?? 0)}{t('notes.gramsUnit')}
                      </Text>
                    </View>
                  </View>
                );
              })}

              {entries.length > 2 && (
                <Text style={styles.mealPreviewMore}>
                  {t('notes.moreDishes')
                    .replace('{count}', (entries.length - 2).toString())
                    .replace('{plural}', entries.length - 2 === 1 ? t('notes.dish') : t('notes.dishes'))}
                </Text>
              )}
            </View>
          );
        })
      )}
    </View>
  );

  // Функции для модального окна воды
  const openWaterModal = () => {
    setTempWaterIntake(waterIntake);
    setShowWaterModal(true);
    
    Animated.spring(waterAnimValue, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    waveIntervalRef.current = setInterval(() => {
      setWavePhase((prev) => (prev + 0.1) % (Math.PI * 2));
    }, 50);
  };

  const closeWaterModal = () => {
    if (waveIntervalRef.current) {
      clearInterval(waveIntervalRef.current);
      waveIntervalRef.current = null;
    }

    Animated.timing(waterAnimValue, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setShowWaterModal(false);
      waveAnim.setValue(0);
      setWavePhase(0);
    });
  };

  const saveWaterIntake = async () => {
    // Сохраняем разницу для API запроса
    const difference = tempWaterIntake - waterIntake;
    
    console.log('💧 Сохранение воды:');
    console.log('  - Было:', waterIntake, 'мл');
    console.log('  - Стало:', tempWaterIntake, 'мл');
    console.log('  - Разница:', difference, 'мл');
    
    // Сразу обновляем UI и закрываем модалку (оптимистичное обновление)
    setWaterIntake(tempWaterIntake);
    closeWaterModal();
    
    // Отправляем API запрос в фоне
    if (authToken && difference !== 0) {
      const dateStr = formatDateForAPI(selectedDate);
      console.log('📤 Отправляем POST /hydration/log с amountMl:', difference, 'date:', dateStr);
      try {
        const response = await apiService.logHydration(authToken, { 
          amountMl: difference,
          date: dateStr 
        });
        console.log('✅ Вода успешно сохранена. Ответ:', JSON.stringify(response, null, 2));
        
        // Очищаем кэш wellness данных и гидратации для обновления графиков
        await apiService.clearCache('wellness:month-summary');
        await apiService.clearCache('hydration');
        
        // Небольшая задержка для синхронизации с бэкендом
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Перезагружаем данные гидратации для текущей даты
        try {
          const hydrationResult = await apiService.getHydrationDaily(authToken, dateStr);
          if (hydrationResult.success && hydrationResult.data) {
            const actualData = (hydrationResult.data as any).data || hydrationResult.data;
            const totalMl = actualData.totalWaterMl || 0;
            setWaterIntake(totalMl);
            setTempWaterIntake(totalMl);
          }
        } catch (error) {
          console.error('❌ Ошибка перезагрузки данных гидратации:', error);
        }
        
        // Обновляем графики после успешного сохранения
        setWellnessRefreshTrigger(prev => prev + 1);
      } catch (error) {
        console.error('❌ Ошибка сохранения воды:', error);
        // При ошибке откатываем изменения UI
        setWaterIntake(waterIntake);
      }
    } else {
      console.log('⚠️ Разница = 0 или нет токена, запрос не отправляется');
    }
  };

  // Все функции рендеринга перенесены в отдельные компоненты

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('notes.title')}</Text>
          <Text style={styles.headerSubtitle}>{t('notes.subtitle')}</Text>
        </View>

        <CalendarWeek selectedDate={selectedDate} onDateSelect={setSelectedDate} />
        <CaloriesChart
          data={dailyCalories}
          targetCalories={nutritionTargets.calories}
          isFemale={userProfile?.gender === 'female' || userProfile?.gender === 'женский'}
          isLoading={isLoadingCalories}
        />
        {renderNutritionMeals()}
        <HealthCard
          healthSummary={healthSummary}
          isLoading={isLoadingHealth}
          healthError={healthError}
          onRefresh={syncAppleHealth}
          onConnect={connectHealthPlatform}
        />
        <View style={styles.trackersRow}>
          <WaterCard 
            waterIntake={waterIntake} 
            waterGoal={waterGoal} 
            onPress={openWaterModal}
            isLoading={isLoadingWater}
          />
          <SleepStressCard
            emoji={getWellnessDisplay().emoji}
            text={getWellnessDisplay().text}
            color={getWellnessDisplay().color}
            isLoading={isLoadingWellness}
            hasData={getWellnessDisplay().hasData}
            onPress={() => setShowSleepStressModal(true)}
          />
        </View>
        <WellnessCharts authToken={authToken} refreshTrigger={wellnessRefreshTrigger} waterGoal={waterGoal} />
        <TipsCard tipText={getTipText()} />

        {/* Модальное окно выбора типа еды - Premium Design */}
        <Modal
          visible={showMealTypeModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowMealTypeModal(false)}
        >
          <TouchableOpacity
            style={styles.mealTypeModalOverlay}
            activeOpacity={1}
            onPress={() => setShowMealTypeModal(false)}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.mealTypeModalContent}>
                {/* Header */}
                <View style={styles.mealTypeModalHeader}>
                  <View style={styles.mealTypeModalTitleContainer}>
                    <Text style={styles.mealTypeModalTitle}>{String(t('selectMealType.title'))}</Text>
                    <Text style={styles.mealTypeModalSubtitle}>
                      {new Date(selectedDate).toLocaleDateString(
                        language === 'en' ? 'en-US' : language === 'kz' ? 'kk-KZ' : 'ru-RU',
                        { 
                          day: 'numeric', 
                          month: 'long',
                          year: 'numeric'
                        }
                      )}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowMealTypeModal(false)}
                    style={styles.mealTypeModalClose}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <X size={20} color="#6B7280" strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>

                {/* 2x2 Grid Layout */}
                <View style={styles.mealTypeGrid}>
                  {[
                    { 
                      type: 'breakfast' as MealType, 
                      label: String(t('selectMealType.breakfast')), 
                      icon: Coffee,
                      iconColor: '#F59E0B',
                      iconBg: '#FEF3C7'
                    },
                    { 
                      type: 'lunch' as MealType, 
                      label: String(t('selectMealType.lunch')), 
                      icon: UtensilsCrossed,
                      iconColor: '#10B981',
                      iconBg: '#D1FAE5'
                    },
                    { 
                      type: 'snack' as MealType, 
                      label: String(t('selectMealType.snack')), 
                      icon: Apple,
                      iconColor: '#3B82F6',
                      iconBg: '#DBEAFE'
                    },
                    { 
                      type: 'dinner' as MealType, 
                      label: String(t('selectMealType.dinner')), 
                      icon: Moon,
                      iconColor: '#8B5CF6',
                      iconBg: '#EDE9FE'
                    },
                  ].map((option) => {
                    const IconComponent = option.icon;
                    return (
                      <TouchableOpacity
                        key={option.type}
                        style={styles.mealTypeCard}
                        onPress={() => {
                          setShowMealTypeModal(false);
                          navigation.navigate('FoodScanner', {
                            mealType: option.type,
                            date: dateKey,
                          });
                        }}
                        activeOpacity={0.7}
                      >
                        <View style={styles.mealTypeCardInner}>
                          <View style={[styles.mealTypeIconWrapper, { backgroundColor: option.iconBg }]}>
                            <IconComponent 
                              size={24} 
                              color={option.iconColor} 
                              strokeWidth={2.5}
                            />
                          </View>
                          <Text style={styles.mealTypeCardLabel}>{option.label}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <WaterModal
          visible={showWaterModal}
          waterIntake={tempWaterIntake}
          waterGoal={waterGoal}
          wavePhase={wavePhase}
          waterAnimValue={waterAnimValue}
          onClose={closeWaterModal}
          onSave={saveWaterIntake}
          onWaterChange={setTempWaterIntake}
        />

        <SleepStressModal
          visible={showSleepStressModal}
          sleepHours={tempSleepHours}
          stressLevel={tempStressLevel}
          onClose={() => setShowSleepStressModal(false)}
          onSave={async (sleep, stress, hours) => {
            setTempSleepQuality(sleep);
            setTempSleepHours(hours);
            setTempStressLevel(stress);
            
            // Сохраняем на сервер через API
            if (authToken) {
              try {
                const sleepHours = hours.toFixed(1);
                const stressLevel = convertStressLevelToAPI(stress);
                
                console.log('💤 Сохранение wellness данных:', { date: dateKey, sleepHours, stressLevel });
                
                const result = await apiService.logWellness(authToken, {
                  date: dateKey,
                  sleepHours,
                  stressLevel,
                });
                
                if (result.success && result.data) {
                  const wellnessLog = (result.data as any)?.data || result.data;
                  console.log('✅ Wellness данные успешно сохранены:', wellnessLog);
                  
                  // Обновляем локальное состояние
                  setWellnessData(wellnessLog);
                  setWellnessDataCache((prev) => ({ ...prev, [dateKey]: wellnessLog }));
                  
                  // Очищаем кэш для обновления графиков
                  await apiService.clearCache('wellness:month-summary');
                  
                  // Небольшая задержка для синхронизации с бэкендом
                  await new Promise(resolve => setTimeout(resolve, 300));
                  
                  // Обновляем графики после успешного сохранения
                  setWellnessRefreshTrigger(prev => prev + 1);
                } else {
                  console.error('❌ Не удалось сохранить wellness данные:', result);
                }
              } catch (error) {
                console.error('❌ Ошибка сохранения wellness данных:', error);
              }
            }
          }}
          onShowFireworks={() => {
            setShowFireworks(true);
            setTimeout(() => {
              setShowFireworks(false);
            }, 1500);
          }}
        />

        <View style={styles.bottomSpacer} />
      </ScrollView>
      
      {/* Кнопка "+" для прошлых дней - вне ScrollView для position fixed */}
      {isPastDate && (
        <TouchableOpacity
          style={styles.addMealButton}
          onPress={() => setShowMealTypeModal(true)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={buttonColors}
            style={styles.addMealButtonGradient}
          >
            <Text style={styles.addMealButtonText}>+</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
      
      <Fireworks visible={showFireworks} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  calendarContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  monthText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
    textTransform: 'capitalize',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayItem: {
    width: 45,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  healthCard: {
    borderRadius: 24,
    padding: 24,
    marginHorizontal: 24,
    marginBottom: 16,
  },
  healthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  healthTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  healthSubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
  },
  healthRefreshButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthRefreshText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  healthStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  healthStat: {
    width: '47%',
    borderRadius: 16,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  healthStatLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 6,
    fontWeight: '600',
  },
  healthStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  healthStatSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  healthHeartRow: {
    marginTop: 18,
    paddingTop: 18,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthHeartLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  healthHeartValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  healthEmptyState: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  healthEmptyText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  healthConnectButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#F97316',
  },
  healthConnectText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  healthSkeletonRow: {
    flexDirection: 'row',
  },
  healthSkeletonItem: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  caloriesMain: {
    marginBottom: 20,
  },
  caloriesLabel: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: 8,
  },
  caloriesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  caloriesValue: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.text,
  },
  caloriesTarget: {
    fontSize: 18,
    color: COLORS.textLight,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  nutritionLoadingContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  nutritionLoadingText: {
    marginTop: 8,
    fontSize: 13,
    color: COLORS.textLight,
  },
  nutritionPlaceholder: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.textLight,
  },
  nutritionHint: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.textLight,
  },
  nutritionError: {
    marginTop: 10,
    fontSize: 13,
    color: '#EF4444',
  },
  mealsCard: {
    paddingTop: 24,
  },
  mealsCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewMoreButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
  },
  viewMoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  mealsLoadingContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  mealsLoadingText: {
    marginTop: 6,
    fontSize: 13,
    color: COLORS.textLight,
  },
  mealEmptyText: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  mealPreviewBlock: {
    marginBottom: 18,
  },
  mealPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  mealIcon: {
    width: 30,
    height: 30,
    marginRight: 10,
    resizeMode: 'contain',
  },
  mealIconLunch: {
    width: 34,
    height: 34,
  },
  mealEmoji: {
    fontSize: 26,
    marginRight: 10,
  },
  mealPreviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  mealPreviewSummary: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  mealPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  mealPreviewInfo: {
    flex: 1,
    marginRight: 12,
  },
  mealPreviewName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  mealPreviewMeta: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  mealPreviewCalories: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  mealPreviewNotes: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.textLight,
    lineHeight: 16,
  },
  mealPreviewMore: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.textLight,
  },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  macroValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  macroTarget: {
    fontSize: 11,
    color: COLORS.textLight,
  },
  activityRow: {
    marginBottom: 12,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  activityEmoji: {
    fontSize: 28,
    marginRight: 16,
  },
  activityInfo: {
    flex: 1,
  },
  activityLabel: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: 2,
  },
  activityValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  sleepStressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  chevron: {
    fontSize: 24,
    color: COLORS.textLight,
    fontWeight: '600',
  },
  tipText: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.text,
  },
  bottomSpacer: {
    height: 100,
  },
  trackersRow: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 16,
    gap: 16,
  },
  trackerCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  trackerCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  waterCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  waterDropContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterStats: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  waterCurrent: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  waterGoal: {
    fontSize: 14,
    color: COLORS.textLight,
    marginLeft: 4,
  },
  waterModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterModalContent: {
    width: '90%',
    maxWidth: 450,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 20,
  },
  waterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  waterModalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  waterModalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterModalCloseText: {
    fontSize: 18,
    color: COLORS.text,
    fontWeight: '600',
  },
  waterModalBody: {
    padding: 24,
  },
  waterTankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    gap: 24,
  },
  waterTankContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterTank: {
    width: 160,
    height: 400,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 3,
    borderColor: '#BBDEFB',
  },
  waterTankSvg: {
    borderRadius: 20,
  },
  waterTankTextOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  waterTankValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  waterTankUnit: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  waterTankDivider: {
    width: 40,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginVertical: 12,
    borderRadius: 1,
  },
  waterTankGoal: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  waterTankPercent: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  waterSliderContainer: {
    height: 400,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterSliderTrack: {
    width: 50,
    height: 400,
    borderRadius: 25,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  waterSliderTrackBg: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  waterSliderFill: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    borderRadius: 25,
  },
  waterSliderThumb: {
    position: 'absolute',
    width: 70,
    height: 70,
    marginLeft: -10,
    marginBottom: -35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterSliderThumbInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 4,
    borderColor: '#2196F3',
  },
  waterSliderThumbDots: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  waterSliderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  waterModalSaveButton: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  waterModalSaveGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  waterModalSaveText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  sleepStressCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    paddingVertical: 8,
  },
  sleepStressEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  sleepStressText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  sleepStressLoading: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  sleepStressFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  sleepStressFooterText: {
    fontSize: 12,
    color: COLORS.textLight,
    marginRight: 4,
  },
  chevronSmall: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  addMealButton: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1000,
    fontWeight: '900',
  },
  addMealButtonGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMealButtonText: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 40,
  },
  mealTypeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  mealTypeModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.12,
    shadowRadius: 40,
    elevation: 20,
  },
  mealTypeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  mealTypeModalTitleContainer: {
    flex: 1,
    marginRight: 16,
  },
  mealTypeModalTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.5,
    marginBottom: 4,
    fontFamily: Platform.select({ ios: 'SF Pro Display', android: 'Roboto' }),
  },
  mealTypeModalSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    letterSpacing: -0.2,
  },
  mealTypeModalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
  mealTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  mealTypeCard: {
    width: '48%',
    height: 110,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  mealTypeCardInner: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealTypeIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  mealTypeCardLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: -0.3,
    textAlign: 'center',
    fontFamily: Platform.select({ ios: 'SF Pro Text', android: 'Roboto' }),
  },
});

export default NotesScreen;

