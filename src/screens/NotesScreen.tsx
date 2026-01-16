import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Platform, Image, Linking, Alert, Modal, Dimensions, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Coffee, UtensilsCrossed, Apple, Moon, X, CircleQuestionMark } from 'lucide-react-native';
import Rate from 'react-native-rate';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService, MealType, NutritionEntry, WellnessLog } from '../services/api';
import { useNutrition } from '../context/NutritionContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { fetchHealthSummary, HealthSummary } from '../services/mobileHealth';
import { useLanguage } from '../context/LanguageContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import GoalTimeScreen from './GoalTimeScreen';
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
  StreakCard,
} from '../components/notes';
import Fireworks from '../components/notes/Fireworks';
import { DailyCaloriesData } from '../services/api';
import { getDeviceHealthApp, getAllHealthApps } from '../utils/deviceHealth';
import MissedPlanPopup from '../components/MissedPlanPopup';
import { useHints } from '../hooks/useHints';
import HintOverlay, { HintConfig } from '../components/HintOverlay';

const areDailyCaloriesEqual = (a: DailyCaloriesData[], b: DailyCaloriesData[]) =>
  a.length === b.length &&
  a.every((item, index) => {
    const other = b[index];
    return other && item.date === other.date && item.totalCalories === other.totalCalories;
  });

const NotesScreen = ({ navigation }: any) => {
  const { authToken, userProfile, loadAuthToken, loadUserProfile, checkAndRegisterDeviceIfNeeded } = useOnboarding();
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
  const [hasSeenGoalTime, setHasSeenGoalTime] = useState(false); // Флаг просмотра экрана goalDays
  const [showGoalTimeModal, setShowGoalTimeModal] = useState(false); // Показывать ли модальное окно goalDays
  const [refreshing, setRefreshing] = useState(false); // Состояние для pull-to-refresh
  const [showMissedPlanPopup, setShowMissedPlanPopup] = useState(false); // Показывать ли попап о пропущенном плане
  const [missedPlanDateKey, setMissedPlanDateKey] = useState<string | null>(null); // Дата пропущенного плана
  const insets = useSafeAreaInsets();
  const dateKey = useMemo(() => formatDateForAPI(selectedDate), [selectedDate]);
  
  // Refs для подсказок
  const scrollViewRef = useRef<ScrollView>(null);
  const calendarRef = useRef<View>(null);
  const waterCardRef = useRef<View>(null);
  const sleepStressCardRef = useRef<View>(null);
  const nutritionCardRef = useRef<View>(null);
  const chartsRef = useRef<View>(null);
  
  // Функция для скролла к элементу
  const scrollToElement = useCallback((ref: React.RefObject<View>, offset: number = 100) => {
    if (ref.current && scrollViewRef.current) {
      ref.current.measureLayout(
        scrollViewRef.current as any,
        (x, y) => {
          scrollViewRef.current?.scrollTo({
            y: Math.max(0, y - offset),
            animated: true,
          });
        },
        () => {
          // Fallback если measureLayout не работает
          setTimeout(() => {
            ref.current?.measure((fx, fy, width, height, px, py) => {
              scrollViewRef.current?.scrollTo({
                y: Math.max(0, py - offset),
                animated: true,
              });
            });
          }, 100);
        }
      );
    }
  }, []);
  
  // Хук для управления подсказками
  const {
    hintsEnabled,
    currentHint,
    currentHintIndex,
    totalHints,
    showHint,
    startHints,
    nextHint,
    skipHints,
    closeHint,
    isHintCompleted,
  } = useHints();
  
  // Функция расчета времени достижения цели (копия из GoalTimeScreen)
  const calculateGoalTime = useCallback((userProfileData: any) => {
    const currentWeight = Number(userProfileData?.weight) || 70;
    const targetWeight = Number(userProfileData?.targetWeight) || 70;
    const height = Number(userProfileData?.height) || 170;
    const goal = userProfileData?.goal || 'maintain';
    const speed = userProfileData?.speed || 'moderate';

    const heightInMeters = height / 100;
    const bmi = currentWeight / (heightInMeters * heightInMeters);
    const weightDiff = Math.abs(currentWeight - targetWeight);
    let baseDays = 60;

    if (goal === 'lose' || goal === 'похудение') {
      if (bmi >= 30) {
        baseDays = 40 + (weightDiff * 8);
      } else if (bmi >= 25) {
        baseDays = 50 + (weightDiff * 10);
      } else {
        baseDays = 60 + (weightDiff * 12);
      }
      if (speed === 'fast' || speed === 'быстро') {
        baseDays *= 0.7;
      } else if (speed === 'slow' || speed === 'медленно') {
        baseDays *= 1.4;
      }
    } else if (goal === 'gain' || goal === 'набор массы') {
      baseDays = 70 + (weightDiff * 15);
      if (speed === 'fast' || speed === 'быстро') {
        baseDays *= 0.8;
      } else if (speed === 'slow' || speed === 'медленно') {
        baseDays *= 1.5;
      }
    } else {
      baseDays = 30 + (weightDiff * 5);
    }

    baseDays = Math.max(30, Math.min(100, baseDays));
    
    // УБИРАЕМ рандомизацию для стабильности значений
    // Используем детерминированный расчет на основе данных пользователя
    const deterministicOffset = ((currentWeight + height) % 7) - 3; // От -3 до +3
    let finalDays = Math.round(baseDays + deterministicOffset);

    if (finalDays % 10 === 0) {
      // Если получилось круглое число, добавляем детерминированное смещение от 1 до 9
      const offset = ((currentWeight + height) % 9) + 1;
      finalDays += offset;
    }

    return Math.max(30, Math.min(100, finalDays));
  }, []);
  
  // Вычисляем оставшиеся дни до цели с безопасной проверкой
  const daysRemaining = useMemo(() => {
    if (!userProfile) return null;
    
    // Проверяем наличие daysRemaining в профиле (если есть - используем его)
    if (userProfile.daysRemaining !== undefined && userProfile.daysRemaining !== null) {
      return Number(userProfile.daysRemaining);
    }
    
    // Если есть goalDays, но нет daysRemaining, вычисляем из дат
    if (userProfile.goalDays) {
      const goalStartDate = userProfile.goalStartDate ? new Date(userProfile.goalStartDate) : new Date();
      const goalEndDate = userProfile.goalEndDate ? new Date(userProfile.goalEndDate) : null;
      
      if (goalEndDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        goalEndDate.setHours(0, 0, 0, 0);
        const diffTime = goalEndDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(0, diffDays);
      }
      
      // Если есть goalDays, но нет дат, возвращаем goalDays
      return Number(userProfile.goalDays);
    }
    
    // Если нет goalDays, но есть данные для расчета, вычисляем
    if (userProfile.weight && userProfile.targetWeight && userProfile.height) {
      return calculateGoalTime(userProfile);
    }
    
    return null;
  }, [userProfile, calculateGoalTime]);
  
  // Исправление для Android: отслеживаем инициализацию insets
  // Это предотвращает растягивание экрана на полную высоту при первом запуске
  // ВАЖНО: проверяем, что insets были обновлены хотя бы один раз
  // Используем состояние для условного рендеринга, чтобы не нарушать правила хуков
  const [isInsetsReady, setIsInsetsReady] = useState(Platform.OS !== 'android');
  const prevInsets = useRef({ top: 0, bottom: 0 });
  const fallbackTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  useEffect(() => {
    if (Platform.OS === 'android') {
      // Проверяем, что insets были обновлены (изменились с начальных значений)
      // Это означает, что SafeAreaProvider инициализировал insets
      const hasChanged = insets.top !== prevInsets.current.top || insets.bottom !== prevInsets.current.bottom;
      
      if (hasChanged) {
        prevInsets.current = { top: insets.top, bottom: insets.bottom };
        // Очищаем fallback таймер, так как insets уже готовы
        if (fallbackTimerRef.current) {
          clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        // Даем небольшую задержку, чтобы убедиться, что layout пересчитан
        const timer = setTimeout(() => {
          setIsInsetsReady(true);
        }, 50);
        return () => clearTimeout(timer);
      } else {
        // Если insets не изменились, устанавливаем fallback таймер
        // Это гарантирует, что экран загрузится даже если insets остались {0, 0}
        if (!fallbackTimerRef.current && !isInsetsReady) {
          fallbackTimerRef.current = setTimeout(() => {
            setIsInsetsReady(true);
            fallbackTimerRef.current = null;
          }, 200);
        }
      }
    }
    
    return () => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };
  }, [insets.top, insets.bottom, isInsetsReady]);
  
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

  // Запуск подсказок при первом входе
  useEffect(() => {
    if (!hintsEnabled || !userProfile || showHint) {
      return;
    }

    // Небольшая задержка, чтобы элементы успели отрендериться
    const timer = setTimeout(() => {
      const hints: HintConfig[] = [
        {
          id: 'notes_calendar',
          targetRef: calendarRef,
          title: String(t('hints.notesCalendar.title')),
          description: String(t('hints.notesCalendar.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
          onNext: () => {
            setTimeout(() => {
              scrollToElement(waterCardRef, 150);
            }, 300);
            nextHint();
          },
        },
        {
          id: 'notes_water',
          targetRef: waterCardRef,
          title: String(t('hints.notesWater.title')),
          description: String(t('hints.notesWater.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
          onNext: () => {
            setTimeout(() => {
              scrollToElement(sleepStressCardRef, 150);
            }, 300);
            nextHint();
          },
        },
        {
          id: 'notes_sleep_stress',
          targetRef: sleepStressCardRef,
          title: String(t('hints.notesSleepStress.title')),
          description: String(t('hints.notesSleepStress.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
          onNext: () => {
            setTimeout(() => {
              scrollToElement(nutritionCardRef, 150);
            }, 300);
            nextHint();
          },
        },
        {
          id: 'notes_nutrition',
          targetRef: nutritionCardRef,
          title: String(t('hints.notesNutrition.title')),
          description: String(t('hints.notesNutrition.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
          onNext: () => {
            setTimeout(() => {
              scrollToElement(chartsRef, 150);
            }, 300);
            nextHint();
          },
        },
        {
          id: 'notes_charts',
          targetRef: chartsRef,
          title: String(t('hints.notesCharts.title')),
          description: String(t('hints.notesCharts.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
        },
      ].filter((hint) => !isHintCompleted(hint.id));

      if (hints.length > 0) {
        // Скроллим к первому элементу
        if (hints[0].targetRef) {
          setTimeout(() => {
            scrollToElement(hints[0].targetRef!, 100);
          }, 500);
        }
        startHints(hints);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [hintsEnabled, userProfile, showHint, startHints, isHintCompleted, t, scrollToElement, nextHint]);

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
      setHealthError(String(t('notes.health.errors.platformNotAvailable')).replace('{platform}', healthPlatformName));
      setIsLoadingHealth(false);
      return;
    }

    // Для iOS fetchHealthSummary сама запросит разрешения через initHealthKit
    // Не нужно запрашивать разрешения дважды
    console.log('🔄 Начинаем синхронизацию с Apple Health...');
    
    const result = await fetchHealthSummary();

    if (result.success && result.data) {
      console.log('✅ Данные Apple Health успешно получены:', result.data);
      setHealthSummary(result.data);
      setHealthError(null);
    } else {
      console.warn('❌ Не удалось получить данные Apple Health:', result.error);
      setHealthSummary(null);
      setHealthError(result.error || String(t('notes.health.errors.failedToGetData')).replace('{platform}', healthPlatformName));
    }
    
    setIsLoadingHealth(false);
  }, [isHealthPlatformSupported, healthPlatformName, t]);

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

  // Временно закомментировано: Apple Health синхронизация
  // useEffect(() => {
  //   syncAppleHealth();
  // }, [syncAppleHealth]);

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

  // Проверяем, нужно ли показать попап о пропущенном плане
  // ВАЖНО: Проверяем попап ПЕРВЫМ, чтобы он показался сразу при загрузке страницы
  useEffect(() => {
    const checkMissedPlan = async () => {
      if (!authToken || !userProfile) {
        return;
      }

      try {
        // Нормализуем dateKey из профиля
        let normalizedDateKey: string | null = null;
        if (userProfile.hasMissedPlanPopup === true && userProfile.missedPlanDateKey) {
          const rawDateKey = userProfile.missedPlanDateKey;
          
          // Нормализуем dateKey: убираем пробелы и проверяем формат
          let tempDateKey = String(rawDateKey).trim();
          
          // Если dateKey в формате ISO (с временем), извлекаем только дату
          if (tempDateKey.includes('T')) {
            tempDateKey = tempDateKey.split('T')[0];
          }
          
          // Исправляем формат: дополняем день и месяц нулями, если нужно
          const dateParts = tempDateKey.split('-');
          if (dateParts.length === 3) {
            const year = dateParts[0];
            const month = dateParts[1].padStart(2, '0');
            const day = dateParts[2].padStart(2, '0');
            tempDateKey = `${year}-${month}-${day}`;
          }
          
          // Проверяем финальный формат YYYY-MM-DD
          const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
          if (dateKeyRegex.test(tempDateKey)) {
            normalizedDateKey = tempDateKey;
          } else {
            console.error('❌ Invalid dateKey format in profile:', {
              original: rawDateKey,
              normalized: tempDateKey,
            });
          }
        }

        // Проверяем, был ли уже показан попап для этого dateKey
        if (normalizedDateKey && userProfile.id) {
          const storageKey = `missed_plan_shown_${userProfile.id}_${normalizedDateKey}`;
          const wasShown = await AsyncStorage.getItem(storageKey);
          
          if (wasShown === 'true') {
            if (__DEV__) {
              console.log('🔍 Missed plan popup already shown for this date:', normalizedDateKey);
            }
            return;
          }

          // Показываем попап и сохраняем флаг
          if (__DEV__) {
            console.log('📋 Showing missed plan popup for date:', normalizedDateKey);
          }
          setMissedPlanDateKey(normalizedDateKey);
          setShowMissedPlanPopup(true);
          // Сохраняем флаг, что попап был показан
          await AsyncStorage.setItem(storageKey, 'true');
        }
      } catch (error) {
        console.error('Error checking missed plan:', error);
      }
    };

    if (authToken && userProfile) {
      checkMissedPlan();
    }
  }, [authToken, userProfile]);

  // Проверяем, видел ли пользователь экран goalDays (привязано к userId)
  // ВАЖНО: Показываем экран ТОЛЬКО для старых пользователей, у которых уже есть goalDays в профиле
  // Новым пользователям не показываем этот экран (они уже видели его при регистрации)
  // ВАЖНО: Проверяем ПОСЛЕ проверки попапа, чтобы GoalTimeScreen не блокировал попап
  useEffect(() => {
    const checkGoalTimeSeen = async () => {
      try {
        if (!userProfile?.id) return;
        
        // Используем userId для уникального ключа для каждого пользователя
        const storageKey = `has_seen_goal_time_${userProfile.id}`;
        const seen = await AsyncStorage.getItem(storageKey);
        setHasSeenGoalTime(seen === 'true');
        
        // Показываем экран ТОЛЬКО если:
        // 1. Пользователь еще не видел экран
        // 2. У пользователя УЖЕ ЕСТЬ goalDays в профиле (старый пользователь)
        // 3. Есть authToken
        // 4. Попап о пропущенном плане НЕ показывается (чтобы не блокировать попап)
        // НЕ показываем для новых пользователей (у которых нет goalDays)
        if (seen !== 'true' && authToken && userProfile && userProfile.goalDays && !showMissedPlanPopup) {
          // Небольшая задержка, чтобы попап успел показаться первым
          setTimeout(() => {
            setShowGoalTimeModal(true);
          }, 100);
        }
      } catch (error) {
        console.error('Error checking goal time seen:', error);
      }
    };
    
    if (authToken && userProfile) {
      checkGoalTimeSeen();
    }
  }, [authToken, userProfile, showMissedPlanPopup]);

  // Функция для запроса оценки приложения (для существующих пользователей)
  const handleRateApp = useCallback(async () => {
    if (!userProfile?.id) return;
    
    try {
      const storageKey = `rate_app_last_shown_${userProfile.id}`;
      const visitCountKey = `rate_app_visit_count_${userProfile.id}`;
      
      // Получаем дату последнего показа и количество посещений
      const lastShownStr = await AsyncStorage.getItem(storageKey);
      const visitCountStr = await AsyncStorage.getItem(visitCountKey);
      const visitCount = visitCountStr ? parseInt(visitCountStr, 10) : 0;
      const newVisitCount = visitCount + 1;
      
      // Сохраняем новое количество посещений
      await AsyncStorage.setItem(visitCountKey, newVisitCount.toString());
      
      // Проверяем, нужно ли показывать запрос оценки
      const shouldShowRate = (() => {
        // Показываем после 5 посещений экрана
        if (newVisitCount < 5) return false;
        
        // Если уже показывали, проверяем, прошло ли 30 дней
        if (lastShownStr) {
          const lastShown = new Date(lastShownStr);
          const daysSinceLastShown = (Date.now() - lastShown.getTime()) / (1000 * 60 * 60 * 24);
          if (daysSinceLastShown < 30) return false;
        }
        
        // Показываем только если количество посещений кратно 10 (после 5, 15, 25 и т.д.)
        // Это означает, что пользователь активно использует приложение
        return (newVisitCount - 5) % 10 === 0;
      })();
      
      if (shouldShowRate) {
        // Сохраняем дату показа
        await AsyncStorage.setItem(storageKey, new Date().toISOString());
        
        // Небольшая задержка перед показом, чтобы не мешать пользователю
        setTimeout(() => {
          const options = {
            AppleAppID: "6756468547",
            GooglePackageName: "com.calify.app",
            preferInApp: true, // Использовать системное окно, если доступно
            openAppStoreIfInAppFails: true, // Если лимит исчерпан, открыть страницу в сторе
          };
          
          Rate.rate(options, (success, error) => {
            if (success) {
              console.log("✅ Окно оценки вызвано успешно");
            }
            if (error) {
              console.log("⚠️ Ошибка при вызове окна оценки:", error);
            }
          });
        }, 3000); // 3 секунды после открытия экрана
      }
    } catch (error) {
      console.error('Error in handleRateApp:', error);
    }
  }, [userProfile?.id]);

  // Проверка и регистрация устройства для уже авторизованных пользователей
  // Выполняется при фокусе экрана (когда пользователь открывает экран заметок)
  // Также проверяем попап при фокусе на экране, чтобы он показывался при каждом заходе
  useFocusEffect(
    useCallback(() => {
      const timers: NodeJS.Timeout[] = [];
      
      // Проверяем и регистрируем устройство в фоне (не блокируем UI)
      if (authToken) {
        // Небольшая задержка, чтобы не блокировать первоначальную загрузку экрана
        const timer = setTimeout(() => {
          checkAndRegisterDeviceIfNeeded();
        }, 2000); // 2 секунды после открытия экрана
        timers.push(timer);
      }
      
      // Проверяем попап при фокусе на экране (если он еще не показывается)
      if (authToken && userProfile && !showMissedPlanPopup) {
        const checkMissedPlanOnFocus = async () => {
          try {
            if (userProfile.hasMissedPlanPopup === true && userProfile.missedPlanDateKey) {
              const rawDateKey = userProfile.missedPlanDateKey;
              let tempDateKey = String(rawDateKey).trim();
              
              if (tempDateKey.includes('T')) {
                tempDateKey = tempDateKey.split('T')[0];
              }
              
              const dateParts = tempDateKey.split('-');
              if (dateParts.length === 3) {
                const year = dateParts[0];
                const month = dateParts[1].padStart(2, '0');
                const day = dateParts[2].padStart(2, '0');
                tempDateKey = `${year}-${month}-${day}`;
              }
              
              const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
              if (dateKeyRegex.test(tempDateKey) && userProfile.id) {
                const storageKey = `missed_plan_shown_${userProfile.id}_${tempDateKey}`;
                const wasShown = await AsyncStorage.getItem(storageKey);
                
                if (wasShown !== 'true') {
                  if (__DEV__) {
                    console.log('📋 Showing missed plan popup on focus for date:', tempDateKey);
                  }
                  setMissedPlanDateKey(tempDateKey);
                  setShowMissedPlanPopup(true);
                  await AsyncStorage.setItem(storageKey, 'true');
                }
              }
            }
          } catch (error) {
            console.error('Error checking missed plan on focus:', error);
          }
        };
        
        // Небольшая задержка, чтобы не блокировать первоначальную загрузку
        const popupTimer = setTimeout(() => {
          checkMissedPlanOnFocus();
        }, 500);
        timers.push(popupTimer);
      }
      
      // Проверяем, нужно ли показать запрос оценки (только для существующих пользователей)
      if (authToken && userProfile && !isInitialLoad) {
        const rateTimer = setTimeout(() => {
          handleRateApp();
        }, 1000); // 1 секунда после открытия экрана
        timers.push(rateTimer);
      }
      
      return () => {
        timers.forEach(timer => clearTimeout(timer));
      };
    }, [authToken, userProfile, showMissedPlanPopup, checkAndRegisterDeviceIfNeeded, isInitialLoad, handleRateApp])
  );

  // Обработчик закрытия попапа (без подтверждения)
  const handleMissedPlanClose = useCallback(() => {
    // СНАЧАЛА сбрасываем dateKey, чтобы попап сразу размонтировался
    setMissedPlanDateKey(null);
    // Затем закрываем попап
    setShowMissedPlanPopup(false);
    
    // После закрытия попапа проверяем, нужно ли показать GoalTimeScreen
    // (если он должен был показаться, но был заблокирован попапом)
    // Используем небольшую задержку, чтобы убедиться, что попап полностью размонтирован
    if (authToken && userProfile?.id && userProfile?.goalDays) {
      const checkGoalTimeAfterPopup = async () => {
        try {
          const storageKey = `has_seen_goal_time_${userProfile.id}`;
          const seen = await AsyncStorage.getItem(storageKey);
          if (seen !== 'true') {
            // Задержка для плавности и чтобы попап успел размонтироваться
            setTimeout(() => {
              setShowGoalTimeModal(true);
            }, 400);
          }
        } catch (error) {
          console.error('Error checking goal time after popup:', error);
        }
      };
      checkGoalTimeAfterPopup();
    }
  }, [authToken, userProfile]);

  // Обработчик подтверждения попапа о пропущенном плане
  const handleMissedPlanAcknowledge = async () => {
    if (!authToken || !missedPlanDateKey) {
      console.warn('⚠️ Cannot acknowledge: missing authToken or missedPlanDateKey');
      // Все равно закрываем попап
      setShowMissedPlanPopup(false);
      setMissedPlanDateKey(null);
      return;
    }

    try {
      // Нормализуем dateKey: убираем пробелы и проверяем формат
      let normalizedDateKey = String(missedPlanDateKey).trim();
      
      // Если dateKey в формате ISO (с временем), извлекаем только дату
      if (normalizedDateKey.includes('T')) {
        normalizedDateKey = normalizedDateKey.split('T')[0];
      }
      
      // Исправляем формат: дополняем день и месяц нулями, если нужно
      const dateParts = normalizedDateKey.split('-');
      if (dateParts.length === 3) {
        const year = dateParts[0];
        const month = dateParts[1].padStart(2, '0');
        const day = dateParts[2].padStart(2, '0');
        normalizedDateKey = `${year}-${month}-${day}`;
      }
      
      // Проверяем финальный формат YYYY-MM-DD
      const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateKeyRegex.test(normalizedDateKey)) {
        console.error('❌ Invalid dateKey format:', {
          original: missedPlanDateKey,
          normalized: normalizedDateKey,
        });
        // Все равно закрываем попап
        setShowMissedPlanPopup(false);
        setMissedPlanDateKey(null);
        return;
      }

      console.log('📋 Acknowledging missed plan for date:', normalizedDateKey);
      
      // СНАЧАЛА сбрасываем dateKey, чтобы попап сразу размонтировался
      setMissedPlanDateKey(null);
      // Затем закрываем попап
      setShowMissedPlanPopup(false);
      
      // Затем отправляем запрос на сервер
      const response = await apiService.acknowledgeMissedPlan(authToken, normalizedDateKey);
      
      if (response.success) {
        console.log('✅ Missed plan acknowledged successfully');
        // Обновляем профиль для синхронизации с сервером
        await loadUserProfile(authToken);
      } else {
        console.error('Failed to acknowledge missed plan:', response.error);
        // Не показываем Alert, так как попап уже закрыт
        // Пользователь может попробовать снова позже
      }
    } catch (error) {
      console.error('Error acknowledging missed plan:', error);
      // Попап уже закрыт, не показываем Alert
    }
  };

  // Проверяем goalEndDate и сохраняем если его нет
  useEffect(() => {
    const checkAndSaveGoalDate = async () => {
      if (!authToken || !userProfile) return;
      
      // Проверяем, есть ли goalEndDate в профиле
      if (!userProfile.goalEndDate) {
        console.log('📅 No goalEndDate in profile, calculating and saving...');
        
        // Проверяем, есть ли данные для расчета
        if (!userProfile.weight || !userProfile.targetWeight || !userProfile.height) {
          console.log('⚠️ Not enough data to calculate goal date');
          return;
        }
        
        // Рассчитываем дни используя функцию calculateGoalTime
        const calculatedDays = calculateGoalTime(userProfile);
        
        // ВАЛИДАЦИЯ: убеждаемся, что calculatedDays - это валидное число в диапазоне 30-100
        const goalDaysNumber = Number(calculatedDays);
        if (isNaN(goalDaysNumber) || goalDaysNumber <= 0 || goalDaysNumber < 30 || goalDaysNumber > 100) {
          console.error('❌ Invalid calculatedDays value:', calculatedDays, 'Expected number between 30 and 100');
          return;
        }
        
        // Вычисляем даты
        const now = new Date();
        const goalStartDate = now.toISOString();
        const endDate = new Date(now);
        endDate.setDate(endDate.getDate() + goalDaysNumber);
        const goalEndDate = endDate.toISOString();
        
        try {
          console.log('💾 Saving goal date to backend:', { goalStartDate, goalEndDate, calculatedDays: goalDaysNumber, type: typeof goalDaysNumber });
          
          // Используем updateGoalDays вместо updateGoalDate, так как эндпоинт /auth/goal-date не поддерживается
          // updateGoalDays также отправляет goalEndDate и goalStartDate на бэкенд
          // ВАЖНО: передаем число, а не строку
          const result = await apiService.updateGoalDays(authToken, goalDaysNumber);
          
          if (result.success && result.data) {
            console.log('✅ Goal date saved successfully:', result.data);
            // Обновляем профиль
            await loadUserProfile();
            // Показываем GoalTimeScreen
            setShowGoalTimeModal(true);
          } else {
            console.error('❌ Failed to save goal date:', result.error);
            // Не критично - приложение продолжит работать
            console.log('ℹ️ App will continue to work, goal date will be saved later');
          }
        } catch (error) {
          console.error('❌ Error saving goal date:', error);
          // Не критично - приложение продолжит работать
          console.log('ℹ️ App will continue to work, goal date will be saved later');
        }
      }
    };
    
    checkAndSaveGoalDate();
  }, [authToken, userProfile, calculateGoalTime, loadUserProfile]);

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
        
        // Временно закомментировано: Apple Health синхронизация
        // Синхронизируем данные Health при возврате (например, после подключения)
        // syncAppleHealth();
        // Обновляем графики при возврате на экран (это вызовет обновление графиков внутри WellnessCharts)
        setWellnessRefreshTrigger(prev => prev + 1);
      }
    });

    return unsubscribe;
  }, [navigation, dateKey, getNutritionByDate, isInitialLoad, wellnessDataCache, dailyNutrition, loadDailyCalories]);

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

  // Функция для обновления данных при pull-to-refresh
  const onRefresh = useCallback(async () => {
    if (!authToken) return;
    
    setRefreshing(true);
    try {
      const dateStr = formatDateForAPI(selectedDate);
      
      // Обновляем все данные параллельно
      await Promise.all([
        getNutritionByDate(dateKey, true), // Обновляем питание для текущей даты
        loadWellnessData(), // Обновляем wellness данные
        loadDailyCalories(true), // Обновляем график калорий (бесшумно)
        (async () => {
          // Обновляем гидратацию
          try {
            const hydrationResult = await apiService.getHydrationDaily(authToken, dateStr);
            if (hydrationResult.success && hydrationResult.data) {
              const actualData = (hydrationResult.data as any).data || hydrationResult.data;
              const totalMl = actualData.totalWaterMl || 0;
              setWaterIntake(totalMl);
              setTempWaterIntake(totalMl);
            }
          } catch (error) {
            console.error('❌ Ошибка обновления гидратации:', error);
          }
        })(),
      ]);
      
      // Обновляем графики после обновления данных
      setWellnessRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error refreshing notes:', error);
    } finally {
      setRefreshing(false);
    }
  }, [authToken, selectedDate, dateKey, getNutritionByDate, loadWellnessData, loadDailyCalories]);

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
            <Text style={styles.viewMoreText}>Раздел питания {'>'}</Text>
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
  // Упрощено: WaterModal теперь управляет своей анимацией через Reanimated
  const openWaterModal = () => {
    setTempWaterIntake(waterIntake);
    setShowWaterModal(true);
  };

  const closeWaterModal = () => {
    setShowWaterModal(false);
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

  // Исправление для Android: рендерим контент только после инициализации insets
  // Это предотвращает растягивание экрана на полную высоту при первом запуске
  if (Platform.OS === 'android' && !isInsetsReady) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          {/* Пустой экран пока insets не готовы */}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView 
        ref={scrollViewRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>{t('notes.title')}</Text>
            <Text style={styles.headerSubtitle}>{t('notes.subtitle')}</Text>
          </View>
          {daysRemaining !== null && daysRemaining !== undefined && (
            <TouchableOpacity
              onPress={() => {
                // Показываем экран GoalTimeScreen при нажатии
                setShowGoalTimeModal(true);
              }}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#FF6B35', '#F7931E', '#FF8C42']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.daysRemainingContainer}
              >
                <Text style={styles.daysRemainingText}>
                  {t('notes.daysRemaining')
                    .replace('{days}', String(daysRemaining))
                    .replace('{plural}', 
                      daysRemaining === 1 
                        ? t('notes.day')
                        : daysRemaining % 10 >= 2 && daysRemaining % 10 <= 4 && (daysRemaining % 100 < 10 || daysRemaining % 100 >= 20)
                        ? t('notes.dayPlural')
                        : t('notes.days')
                    )}
                </Text>
                <CircleQuestionMark size={16} color="#FFFFFF" style={styles.daysRemainingIcon} />
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        <View ref={calendarRef} collapsable={false}>
          <CalendarWeek selectedDate={selectedDate} onDateSelect={setSelectedDate} />
        </View>
        <CaloriesChart
          data={dailyCalories}
          targetCalories={nutritionTargets.calories}
          isFemale={userProfile?.gender === 'female' || userProfile?.gender === 'женский'}
          isLoading={isLoadingCalories}
        />
        {/* Стрикт карточка */}
        {userProfile && (
          <StreakCard 
            streak={userProfile.streak ?? 0} 
            goal={userProfile.goal}
          />
        )}
        <View ref={nutritionCardRef} collapsable={false}>
          {renderNutritionMeals()}
        </View>
        {/* Временно закомментировано: Apple Health */}
        {/* <HealthCard
          healthSummary={healthSummary}
          isLoading={isLoadingHealth}
          healthError={healthError}
          onRefresh={syncAppleHealth}
          onConnect={connectHealthPlatform}
        /> */}
        <View style={styles.trackersRow}>
          <View ref={waterCardRef} collapsable={false}>
            <WaterCard 
              waterIntake={waterIntake} 
              waterGoal={waterGoal} 
              onPress={openWaterModal}
              isLoading={isLoadingWater}
            />
          </View>
          <View ref={sleepStressCardRef} collapsable={false}>
            <SleepStressCard
              emoji={getWellnessDisplay().emoji}
              text={getWellnessDisplay().text}
              color={getWellnessDisplay().color}
              isLoading={isLoadingWellness}
              hasData={getWellnessDisplay().hasData}
              onPress={() => setShowSleepStressModal(true)}
            />
          </View>
        </View>
        <View ref={chartsRef} collapsable={false}>
          <WellnessCharts authToken={authToken} refreshTrigger={wellnessRefreshTrigger} waterGoal={waterGoal} />
        </View>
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
                  await apiService.clearCache(`wellness:${dateKey}`);
                  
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
          style={[styles.addMealButton, { bottom: 90 + (Platform.OS === 'android' ? Math.max(insets.bottom, 24) : 0) }]}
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

      {/* Dev‑кнопки: тест попапа и сброс подсказок */}
      {__DEV__ && (
        <View style={{ position: 'absolute', bottom: 100, right: 20, gap: 8, zIndex: 9999 }}>
          <TouchableOpacity
            style={{
              backgroundColor: '#F97316',
              padding: 12,
              borderRadius: 8,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.25,
              shadowRadius: 4,
              elevation: 5,
            }}
            onPress={() => {
              const testDate = new Date();
              testDate.setDate(testDate.getDate() - 1); // Вчерашняя дата
              const testDateKey = formatDateForAPI(testDate);
              console.log('🧪 TEST: Showing missed plan popup for date:', testDateKey);
              setMissedPlanDateKey(testDateKey);
              setShowMissedPlanPopup(true);
            }}
          >
            <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 12 }}>
              TEST POPUP
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              backgroundColor: '#111827',
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: 8,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.25,
              shadowRadius: 4,
              elevation: 5,
            }}
            onPress={async () => {
              try {
                // Ключи из useHints
                await AsyncStorage.removeItem('hints_completed');
                await AsyncStorage.removeItem('hints_enabled');
                console.log('🧪 HINTS CLEARED: hints_completed & hints_enabled removed from AsyncStorage');
              } catch (error) {
                console.error('🧪 Error clearing hints from AsyncStorage:', error);
              }
            }}
          >
            <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 10 }}>
              CLEAR HINTS
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Попап о пропущенном плане */}
      {/* ВАЖНО: Рендерим попап только если есть dateKey и флаг показа установлен */}
      {/* Это гарантирует, что попап полностью размонтируется при закрытии */}
      {missedPlanDateKey && showMissedPlanPopup ? (
        <MissedPlanPopup
          visible={showMissedPlanPopup}
          dateKey={missedPlanDateKey}
          onClose={handleMissedPlanClose}
          onAcknowledge={handleMissedPlanAcknowledge}
        />
      ) : null}

      {/* Модальное окно для GoalTimeScreen для старых пользователей */}
      {showGoalTimeModal && (
        <Modal
          visible={showGoalTimeModal}
          animationType="slide"
          transparent={false}
          onRequestClose={() => {
            // Не позволяем закрыть модальное окно до просмотра
          }}
        >
          <GoalTimeScreen
            navigation={navigation}
            route={{
              params: {
                isExistingUser: true,
                goalDays: daysRemaining || userProfile?.goalDays || userProfile?.daysRemaining, // Передаем текущее значение дней
                onNext: async () => {
                  // Сохраняем флаг что пользователь видел экран (привязано к userId)
                  if (userProfile?.id) {
                    const storageKey = `has_seen_goal_time_${userProfile.id}`;
                    await AsyncStorage.setItem(storageKey, 'true');
                  }
                  setHasSeenGoalTime(true);
                  setShowGoalTimeModal(false);
                  // Обновляем профиль чтобы получить обновленные данные
                  await loadUserProfile();
                },
              },
            }}
          />
        </Modal>
      )}

      {/* Подсказки */}
      <HintOverlay
        visible={showHint}
        hint={currentHint}
        onClose={closeHint}
        onNext={nextHint}
        onSkip={skipHints}
        totalHints={totalHints}
        currentHintIndex={currentHintIndex}
      />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  daysRemainingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 4,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  daysRemainingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginRight: 6,
  },
  daysRemainingIcon: {
    marginLeft: 2,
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

