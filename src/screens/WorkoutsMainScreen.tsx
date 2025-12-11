import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ImageBackground, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Activity, Calendar, Flame, TrendingUp, Play, Edit3 } from 'lucide-react-native';
import Svg, { Path, Circle, Line, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
import { COLORS } from '../constants/colors';
import { WEEKLY_WORKOUT_PLAN, WorkoutDay } from '../data/workoutPlan';
import { GeneratedWorkout, apiService, WorkoutWeekResponse } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { capitalizeFirst } from '../utils/textFormatter';
import { useLanguage } from '../context/LanguageContext';
import { useFocusEffect } from '@react-navigation/native';
import {
  scaleWidth,
  scaleHeight,
  scaleFont,
  scaleSize,
  getAdaptivePadding,
  getAdaptiveMargin,
  getAdaptiveCardHeight,
  getAdaptiveIconSize,
  getAdaptiveFontSize,
  getAdaptiveBorderRadius,
  getAdaptiveGap,
  isSmallScreen,
  isLargeScreen,
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
} from '../utils/responsive';

const WorkoutsMainScreen = ({ navigation }: any) => {
  const { t, language } = useLanguage();
  const [workoutPlan, setWorkoutPlan] = useState({
    type: 'gym', // 'home', 'gym', 'outdoor'
    frequency: 4, // тренировок в неделю
    goal: 'Похудение',
  });
  const [workouts, setWorkouts] = useState<WorkoutDay[]>(WEEKLY_WORKOUT_PLAN);
  const [completionRange, setCompletionRange] = useState<{ date: string; completed: boolean }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { authToken, userProfile } = useOnboarding();

  const hasNavigatedRef = useRef(false);

  // Загружаем тренировки:
  // - если есть интернет и токен — ВСЕГДА пробуем сначала через API (чтобы не висел старый план)
  // - локальный кэш используем только как резерв на случай ошибки сети/сервера
  useEffect(() => {
    const loadWorkouts = async () => {
      try {
        setIsLoading(true);
        
        if (!authToken) {
          // Нет токена - используем локальные данные или моковые
          const storedWorkouts = await AsyncStorage.getItem('workout_week_data');
          if (storedWorkouts) {
            const parsed = JSON.parse(storedWorkouts);
            setWorkouts(parsed);
          } else {
            setWorkouts(WEEKLY_WORKOUT_PLAN);
          }
          setIsLoading(false);
          return;
        }

        // Всегда пробуем сначала получить актуальные данные недели с сервера
        const today = new Date();
        const monthString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        
        const response = await apiService.getWorkoutWeek(authToken, monthString);
        
        // Проверяем успешность ответа и наличие данных
        if (response.success && response.data && response.data.workouts && Array.isArray(response.data.workouts) && response.data.workouts.length > 0) {
          // Конвертируем данные недели в формат WorkoutDay
          const convertedWorkouts: WorkoutDay[] = response.data.workouts.map((workout) => {
            const workoutDate = new Date(workout.date);
            const dayName = getDayName(workoutDate.getDay());

          // Если бэк вернул duration в минутах — используем его, иначе считаем по количеству упражнений
          const hasApiDuration = (workout as any).duration !== undefined && (workout as any).duration !== null;
          const durationString = hasApiDuration
            ? `${(workout as any).duration} ${t('workouts.main.minutes')}`
            : calculateDuration(workout.exercises || []);

            return {
              id: `workout-${workout.date}`,
              day: dayName,
              label: workout.workoutTitle,
              focus: workout.focus,
            duration: durationString,
              intensity: mapLevelToIntensity(workout.level),
              calories: estimateCalories((workout.exercises || []).length, workout.level),
              exercises: workout.exercises && Array.isArray(workout.exercises) ? workout.exercises.map((ex) => ({
                id: `exercise-${ex.id}`,
                name: capitalizeFirst(ex.title),
                description: ex.description ? capitalizeFirst(ex.description) : '',
                sets: 3,
                reps: ex.duration && ex.duration.type === 'reps' ? String(ex.duration.value) : '10-12',
                rest: '60 сек',
                equipment: ex.equipment ? capitalizeFirst(ex.equipment) : '',
                tips: [],
              video: (ex as any).video || (ex as any).videoUrl || (ex as any).video_url || '',
                exerciseId: ex.id, // Сохраняем оригинальный числовой ID для API
              })) : [],
              isRest: false,
            };
          });
          
          // Сохраняем локально
          await AsyncStorage.setItem('workout_week_data', JSON.stringify(convertedWorkouts));
          await AsyncStorage.setItem('workout_week_timestamp', Date.now().toString());
          
          setWorkouts(convertedWorkouts);
        } else {
          // План тренировок не найден (success: false или data пустая)
          console.log('Workout plan not found or empty on server, redirecting to survey');
          
          // Чистим локальный кэш плана, чтобы не висела старая неделя
          try {
            await AsyncStorage.removeItem('workout_week_data');
            await AsyncStorage.removeItem('workout_week_timestamp');
          } catch (e) {
            console.error('Failed to clear cached workout week when no plan on server:', e);
          }
          
          // Сохраняем флаг, что у пользователя нет активной программы
          await AsyncStorage.setItem('workout_no_program', 'true');
          
          setIsLoading(false);
          
          // Сразу отправляем на опросник, не показывая старый план
            const parentNavigator = navigation.getParent();
            if (parentNavigator) {
              parentNavigator.navigate('WorkoutSurvey1');
            } else {
              navigation.navigate('WorkoutSurvey1');
            }
          return;
        }
      } catch (error) {
        console.error('Error loading workouts:', error);
        // В случае ошибки сети/сервера пытаемся показать последний сохраненный план
        const storedWeekData = await AsyncStorage.getItem('workout_week_data');
        if (storedWeekData) {
          const parsed = JSON.parse(storedWeekData);
          setWorkouts(parsed);
        } else {
          setWorkouts(WEEKLY_WORKOUT_PLAN);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadWorkouts();
  }, [authToken]);

  // Обновляем данные при каждом фокусе экрана (для повторных заходов)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      // Просто перезагружаем тренировки при каждом заходе на экран
      // loadWorkouts сам проверит, есть ли план на сервере
    });

    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    const loadCompletionRange = async () => {
      if (!authToken) {
        setCompletionRange([]);
        return;
      }
      try {
        const res = await apiService.getWorkoutCompletionRange(authToken);
        if (res.success && res.data) {
          setCompletionRange(res.data);
        } else {
          setCompletionRange([]);
        }
      } catch (e) {
        console.error('Failed to load workout completion range:', e);
        setCompletionRange([]);
      }
    };
    loadCompletionRange();
  }, [authToken]);

  // Вспомогательные функции
  const getDayName = (dayIndex: number): string => {
    const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    return days[dayIndex];
  };

  const mapLevelToIntensity = (level: string): 'низкая' | 'средняя' | 'высокая' => {
    const levelLower = level.toLowerCase();
    if (levelLower.includes('beginner') || levelLower.includes('низк')) return 'низкая';
    if (levelLower.includes('advanced') || levelLower.includes('высок')) return 'высокая';
    return 'средняя';
  };

  const calculateDuration = (exercises: any[]): string => {
    const minutes = exercises.length * 5;
    return `${minutes} ${t('workouts.main.minutes')}`;
  };

  const estimateCalories = (exerciseCount: number, level: string): number => {
    const baseCalories = exerciseCount * 50;
    const levelMultiplier = level.includes('beginner') ? 0.8 : level.includes('advanced') ? 1.2 : 1;
    return Math.round(baseCalories * levelMultiplier);
  };

  // Проверка опроса теперь встроена в loadWorkouts, этот useEffect не нужен

  const dayShort: Record<string, string> = {
    Понедельник: 'Пн',
    Вторник: 'Вт',
    Среда: 'Ср',
    Четверг: 'Чт',
    Пятница: 'Пт',
    Суббота: 'Сб',
    Воскресенье: 'Вс',
  };

  const dayNames = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  const dayNamesShort = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  // Получаем сегодняшний день недели (0 = воскресенье, 1 = понедельник, ...)
  const today = new Date();
  const todayDayOfWeek = today.getDay(); // 0-6
  const todayDayIndex = todayDayOfWeek === 0 ? 6 : todayDayOfWeek - 1; // Конвертируем в 0-6 (понедельник = 0)

  // Создаем массив из 7 дней недели
  const [completedDates, setCompletedDates] = useState<string[]>([]);

  // weekDays строим строго по датам, которые вернул бэкенд (workout.date),
  // без пересчёта по дням недели и без хардкода
  const weekDays = workouts.map((workout) => {
    const dateString = workout.id.replace('workout-', '');
    const workoutDate = new Date(dateString);
    const workoutDayOfWeek = workoutDate.getDay(); // 0 (вс) - 6 (сб)
      const workoutDayIndex = workoutDayOfWeek === 0 ? 6 : workoutDayOfWeek - 1;
    const isCompletedForDate = completedDates.includes(dateString);

      return {
        id: workout.id,
      day: dayNamesShort[workoutDayIndex],
        name: workout.label,
        isRest: workout.isRest || false,
      completed: isCompletedForDate,
      isToday: workoutDayIndex === todayDayIndex,
      date: dateString,
    };
  });

  const activeWorkoutsCount = workouts.filter((w) => !w.isRest).length;
  const allWorkoutsCompleted =
    activeWorkoutsCount > 0 &&
    workouts
      .filter((w) => !w.isRest)
      .every((w) => completedDates.includes(w.id.replace('workout-', '')));

  useEffect(() => {
    const syncPlanMeta = async () => {
      try {
        const surveyDataStr = await AsyncStorage.getItem('workout_survey_data');
        const surveyData = surveyDataStr ? JSON.parse(surveyDataStr) : null;
        const derivedFrequency =
          surveyData?.workoutFrequency ||
          (activeWorkoutsCount > 0 ? activeWorkoutsCount : undefined);
        const derivedType = surveyData?.workoutLocation;
        const derivedGoal = userProfile?.goal || surveyData?.goal;

        setWorkoutPlan((prev) => ({
          type: derivedType || prev.type,
          frequency: derivedFrequency || prev.frequency,
          goal: derivedGoal || prev.goal,
        }));
      } catch (error) {
        console.error('Failed to sync workout plan meta:', error);
      }
    };

    syncPlanMeta();
  }, [userProfile, workouts, activeWorkoutsCount]);

  // Загружаем локально завершенные тренировки, чтобы подсветить дни в расписании
  useEffect(() => {
    const loadCompletedDates = async () => {
      try {
        const stored = await AsyncStorage.getItem('completed_workouts');
        const parsed: string[] = stored ? JSON.parse(stored) : [];
        setCompletedDates(parsed);
      } catch (e) {
        console.error('Failed to load completed workouts from storage:', e);
      }
    };

    const unsubscribe = navigation.addListener('focus', loadCompletedDates);
    loadCompletedDates();

    return unsubscribe;
  }, [navigation]);

  // Загружаем диапазон завершений для графика
  const loadCompletionRange = useCallback(async () => {
    if (!authToken) {
      setCompletionRange([]);
      return;
    }
    try {
      const today = new Date();
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const startStr = start.toISOString().slice(0, 10);
      const endStr = end.toISOString().slice(0, 10);

      const res = await apiService.getWorkoutCompletionRange(authToken, startStr, endStr);
      console.log('📈 completionRange API response:', JSON.stringify(res, null, 2));

      if (res.success && Array.isArray(res.data)) {
        const normalized = res.data
          .map((item) => {
            const date = item?.date || (item as any)?.workoutDate || (item as any)?.day;
            if (!date) return null;

            const completedRaw =
              typeof item?.completed === 'boolean'
                ? item.completed
                : (item as any)?.workoutsCompleted ??
                  (item as any)?.completedCount ??
                  (item as any)?.count ??
                  (item as any)?.total ??
                  0;

            return {
              date,
              completed: Boolean(completedRaw && Number(completedRaw) > 0),
            };
          })
          .filter(Boolean) as { date: string; completed: boolean }[];

        const fallbackFromLocal =
          normalized.length === 0 && completedDates.length > 0
            ? completedDates.map((d) => ({ date: d, completed: true }))
            : [];

        const merged = normalized.length > 0 ? normalized : fallbackFromLocal;

        merged.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        console.log('📊 completionRange normalized:', merged);
        setCompletionRange(merged);
      } else {
        if (completedDates.length > 0) {
          const fallback = completedDates
            .map((d) => ({ date: d, completed: true }))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          console.log('📊 completionRange fallback (local completedDates):', fallback);
          setCompletionRange(fallback);
        } else {
          setCompletionRange([]);
        }
      }
    } catch (e) {
      console.error('Failed to load workout completion range:', e);
      if (completedDates.length > 0) {
        const fallback = completedDates
          .map((d) => ({ date: d, completed: true }))
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        console.log('📊 completionRange fallback after error:', fallback);
        setCompletionRange(fallback);
      } else {
        setCompletionRange([]);
      }
    }
  }, [authToken, completedDates]);

  useEffect(() => {
    loadCompletionRange();
  }, [loadCompletionRange]);

  useFocusEffect(
    useCallback(() => {
      loadCompletionRange();
    }, [loadCompletionRange])
  );

  // Прогресс по завершённым тренировкам
  const completedCount = completionRange.filter((c) => c.completed).length;
  const targetWeekly = workoutPlan.frequency || activeWorkoutsCount || 3;
  const progressValue = targetWeekly > 0 ? Math.min(completedCount / targetWeekly, 1) : 0;

  const progressAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      Animated.timing(progressAnim, {
        toValue: progressValue,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }, [progressValue, progressAnim])
  );


  // Форматируем дату тренировки в человекочитаемый вид (например, "12 декабря")
  const formatWorkoutDate = (dateString: string | null): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';

    const months = [
      'января',
      'февраля',
      'марта',
      'апреля',
      'мая',
      'июня',
      'июля',
      'августа',
      'сентября',
      'октября',
      'ноября',
      'декабря',
    ];

    const day = date.getDate();
    const month = months[date.getMonth()] || '';
    return `${day} ${month}`;
  };

  // Выбираем фон для фокуса тренировки
  const getFocusBackground = (focus?: string) => {
    if (!focus) return null;
    const lower = focus.toLowerCase();

    const men = {
      chest: require('../../assets/gym_men/breasts.png'),
      back: require('../../assets/gym_men/back.png'),
      shoulders: require('../../assets/gym_men/shoulders.png'),
      legs: require('../../assets/gym_men/legs.png'),
      arms: require('../../assets/gym_men/hands.png'),
      abs: require('../../assets/gym_men/abs.png'),
    };

    const women = {
      back: require('../../assets/gym_women/back-bg.jpg'),
      shoulders: require('../../assets/gym_women/shoulder-bg.jpg'),
      legs: require('../../assets/gym_women/legs-bg.jpg'),
      arms: require('../../assets/gym_women/hands-bg.png'),
      glutes: require('../../assets/gym_women/popa-bg.png'),
      abs: require('../../assets/gym_women/abs-bg.png'),
    };

    const set = isFemale ? women : men;

    if (lower.includes('груд') || lower.includes('chest')) {
      return (set as any).chest || men.chest;
    }
    if (lower.includes('спина') || lower.includes('back')) {
      return set.back;
    }
    if (lower.includes('плеч') || lower.includes('shoulder')) {
      return set.shoulders || set.back;
    }
    if (lower.includes('ног') || lower.includes('legs') || lower.includes('lower')) {
      return set.legs;
    }
    if (lower.includes('рук') || lower.includes('arms')) {
      return set.arms;
    }
    if (lower.includes('ягод') || lower.includes('glute')) {
      return (set as any).glutes || set.legs;
    }
    if (lower.includes('пресс') || lower.includes('abs') || lower.includes('core')) {
      return set.abs;
    }

    return set.abs || men.abs;
  };

  // Локализуем название фокуса (arms, legs, back и т.д.) под язык пользователя
  const getLocalizedFocusLabel = (focus?: string): string => {
    if (!focus) return '';
    const key = focus.toLowerCase();

    const mapRu: Record<string, string> = {
      arms: 'Руки',
      legs: 'Ноги',
      back: 'Спина',
      chest: 'Грудь',
      shoulders: 'Плечи',
      abs: 'Пресс',
      core: 'Кор',
      full_body: 'Все тело',
    };

    const mapEn: Record<string, string> = {
      arms: 'Arms',
      legs: 'Legs',
      back: 'Back',
      chest: 'Chest',
      shoulders: 'Shoulders',
      abs: 'Abs',
      core: 'Core',
      full_body: 'Full body',
    };

    const mapKz: Record<string, string> = {
      arms: 'Қолдар',
      legs: 'Аяқтар',
      back: 'Арқа',
      chest: 'Кеуде',
      shoulders: 'Иықтар',
      abs: 'Пресс',
      core: 'Ядро',
      full_body: 'Толық дене',
    };

    const dict =
      language === 'ru' ? mapRu :
      language === 'kz' ? mapKz :
      mapEn;

    return dict[key] || capitalizeFirst(focus);
  };

  const renderWeekPlan = () => (
    <View style={styles.card}>
          <View style={styles.weekPlanHeader}>
            <View style={styles.weekPlanHeaderLeft}>
              <Text style={styles.cardTitle}>Расписание на неделю</Text>
            </View>
        <TouchableOpacity 
          style={styles.editIconButton}
          onPress={() => {
            const parentNavigator = navigation.getParent();
            if (parentNavigator) {
              parentNavigator.navigate('WorkoutSurvey1');
            } else {
              navigation.navigate('WorkoutSurvey1');
            }
          }}
          activeOpacity={0.8}
        >
          <Edit3 size={20} color="#111827" strokeWidth={2.2} />
        </TouchableOpacity>
    </View>
      
      <View style={styles.weekDaysContainer}>
        {weekDays.map((item, index) => {
          const workout = workouts.find(w => w.id === item.id);
          const isLast = index === weekDays.length - 1;
          const focusBackground = workout ? getFocusBackground(workout.focus) : null;
          
          const content = (
            <View
          style={[
            styles.dayItem,
                item.isToday && !item.completed && styles.dayItemToday,
                item.isToday && item.completed && styles.dayItemTodayCompleted,
            item.isRest && styles.dayItemRest,
                isLast && styles.dayItemLast,
          ]}
        >
          <View style={styles.dayLeft}>
            <View style={[
              styles.dayCircle,
              item.completed && styles.dayCircleCompleted,
              item.isToday && styles.dayCircleToday,
              item.isRest && styles.dayCircleRest,
            ]}>
              {item.completed ? (
                <Text style={styles.checkmark}>✓</Text>
              ) : (
                <Text style={[
                  styles.dayText,
                  item.isToday && styles.dayTextToday,
                ]}>{item.day}</Text>
              )}
            </View>
            <View style={styles.dayInfo}>
                  {/* Фокус в виде маленького бейджа сверху, наподобие "Aerobics" */}
                  {!item.isRest && workout?.focus && (
                    <View style={styles.dayFocusBadge}>
                      <Text style={styles.dayFocusText}>{getLocalizedFocusLabel(workout.focus)}</Text>
                    </View>
                  )}
                  <Text 
                    style={[
                styles.dayName,
                item.isRest && styles.dayNameRest,
                      item.isToday && styles.dayNameToday,
                    ]}
                    numberOfLines={1}
                  >
                {item.name}
              </Text>
                  {!item.isRest && workout && (
                    <View style={styles.dayMetaContainer}>
                      <View style={styles.dayDurationBadge}>
                        <Text style={styles.dayDuration}>{workout.duration}</Text>
                      </View>
                      {item.date && (
                        <View style={styles.dayDateBadge}>
                          <Text style={styles.dayDateText}>{formatWorkoutDate(item.date)}</Text>
                        </View>
                      )}
                    </View>
              )}
            </View>
          </View>
          {!item.isRest && (
                <View style={styles.playButtonContainer}>
                  <LinearGradient
                    colors={['#F97316', '#FB923C']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.playButtonGradient}
                  >
                    <Play size={20} color="#FFFFFF" strokeWidth={2.5} />
                  </LinearGradient>
                  </View>
              )}
                </View>
          );

          return (
            <TouchableOpacity
              key={index}
              disabled={item.isRest}
              onPress={() => {
                if (!item.isRest) {
                  navigation.navigate('WorkoutDetail', { workoutId: item.id, workoutDate: item.date });
                }
              }}
              activeOpacity={0.85}
            >
              {focusBackground && !item.isRest ? (
                <ImageBackground
                  source={focusBackground}
                  style={styles.dayBackground}
                  imageStyle={styles.dayBackgroundImage}
                >
                  <View style={styles.dayBackgroundOverlay} />
                  {content}
                </ImageBackground>
              ) : (
                content
          )}
        </TouchableOpacity>
          );
        })}
      </View>

      {allWorkoutsCompleted && (
        <TouchableOpacity
          style={styles.tryOtherButton}
          activeOpacity={0.9}
          onPress={() => {
            const parentNavigator = navigation.getParent();
            if (parentNavigator) {
              parentNavigator.navigate('WorkoutSurvey1');
            } else {
              navigation.navigate('WorkoutSurvey1');
            }
          }}
        >
          <LinearGradient
            colors={['#111827', '#020617']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.tryOtherButtonGradient}
          >
            <Text style={styles.tryOtherButtonText}>Попробовать другие тренировки</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );

  // Акцентные цвета по полу
  const isFemale =
    userProfile?.gender &&
    (userProfile.gender.toLowerCase().includes('жен') || userProfile.gender.toLowerCase() === 'female');
  const accentColor = isFemale ? '#F472B6' : '#F97316';
  const accentGradient = isFemale
    ? ['rgba(244,114,182,0.16)', 'rgba(244,114,182,0.08)']
    : ['rgba(249,115,22,0.16)', 'rgba(249,115,22,0.08)'];
  const accentSoftBg = isFemale ? 'rgba(244,114,182,0.12)' : 'rgba(249,115,22,0.12)';
  const accentSoftBorder = isFemale ? 'rgba(244,114,182,0.35)' : 'rgba(249,115,22,0.35)';

  // Топовые фокусы недели по количеству тренировок
  const focusCounts = workouts
    .filter((w) => !w.isRest && w.focus)
    .reduce((acc, workout) => {
      const key = (workout.focus || '').toLowerCase();
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const focusKeysSorted = Object.entries(focusCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);

  const focusBadges = (focusKeysSorted.length > 0 ? focusKeysSorted : ['full_body'])
    .slice(0, 3)
    .map(getLocalizedFocusLabel);

  // Круговой прогресс для статистики
  const renderChart = (customSize?: number) => {
    const size = customSize ?? scaleWidth(190);
    const stroke = 16;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const animatedStroke = progressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [circumference, 0],
    });

    return (
      <View style={styles.circleWrapper}>
        <Svg width={size} height={size}>
          <Defs>
            <SvgLinearGradient id="circleGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor={accentColor} stopOpacity="0.9" />
              <Stop offset="100%" stopColor={accentColor} stopOpacity="0.7" />
            </SvgLinearGradient>
          </Defs>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E5E7EB"
            strokeWidth={stroke}
            fill="none"
          />
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#circleGradient)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={animatedStroke}
            fill="none"
            rotation="-90"
            originX={size / 2}
            originY={size / 2}
          />
        </Svg>
        <View style={styles.circleCenter}>
          <Text style={[styles.circleValue, { color: accentColor }]}>
            {completedCount}/{targetWeekly || '?'}
          </Text>
          <Text style={styles.circleLabel}>{t('workouts.main.completed') || 'Выполнено'}</Text>
        </View>
      </View>
    );
  };

  const displayedFrequency = workoutPlan.frequency || activeWorkoutsCount || 0;
  const displayedGoal =
    (workoutPlan.goal && workoutPlan.goal.trim().length > 0 && workoutPlan.goal) ||
    (userProfile?.goal && userProfile.goal.trim().length > 0 && userProfile.goal) ||
    (t('workouts.main.goalFallback') as string);

  const renderStatsCard = () => (
    <View style={styles.statsCard}>
      <View style={styles.statsHeader}>
        <View style={styles.statsHeaderLeft}>
          <View style={styles.statsIconContainer}>
            <TrendingUp size={22} color={accentColor} strokeWidth={2.5} />
          </View>
          <Text style={styles.statsCardTitle}>
            {t('workouts.main.statsTitle') as string}
          </Text>
        </View>
      </View>

      <View style={styles.statsContentRow}>
        <View style={styles.statsProgress}>{renderChart(scaleWidth(170))}</View>

        <View style={styles.statsInfo}>
          <View style={[styles.infoBlock, { backgroundColor: accentSoftBg, borderColor: accentSoftBorder }]}>
            <Text style={styles.infoLabel}>Тренировок в неделю</Text>
            <Text style={[styles.infoValue, { color: accentColor }]}>{displayedFrequency}</Text>
            <Text style={styles.infoSubtext}>Держим стабильный ритм</Text>
          </View>

          <View style={[styles.infoBlock, styles.infoBlockSecondary]}>
            <Text style={styles.infoLabel}>Фокус на мышцы</Text>
            <View style={styles.focusChipsRow}>
              {focusBadges.map((label) => (
                <View
                  key={label}
                  style={[
                    styles.focusChip,
                    { backgroundColor: accentSoftBg, borderColor: accentSoftBorder },
                  ]}
                >
                  <View style={[styles.focusDot, { backgroundColor: accentColor }]} />
                  <Text style={styles.focusChipText}>{label}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.infoSubtext}>Балансируем нагрузку по неделе</Text>
          </View>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <SkeletonLoader width={200} height={32} borderRadius={8} />
          </View>

          {/* Skeleton для stats */}
          <View style={[styles.skeletonCard, { marginHorizontal: 24, marginBottom: 16 }]}>
            <SkeletonLoader width={100} height={20} borderRadius={6} style={{ marginBottom: 16 }} />
            <SkeletonLoader width="100%" height={120} borderRadius={12} style={{ marginBottom: 16 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              {[1, 2].map((i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                <SkeletonLoader width={40} height={40} borderRadius={20} style={{ marginBottom: 8 }} />
                <SkeletonLoader width={50} height={24} borderRadius={8} style={{ marginBottom: 4 }} />
                  <SkeletonLoader width="60%" height={14} borderRadius={6} style={{ marginBottom: 2 }} />
                  <SkeletonLoader width="70%" height={12} borderRadius={6} />
              </View>
              ))}
            </View>
          </View>

          {/* Skeleton для week plan */}
          <View style={[styles.skeletonCard, { marginHorizontal: 24, marginBottom: 16 }]}>
            <SkeletonLoader width={180} height={20} borderRadius={6} style={{ marginBottom: 16 }} />
            <View style={{ backgroundColor: '#F8F9FA', borderRadius: 16, padding: 16, marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 }}>
                <View style={{ alignItems: 'center' }}>
                  <SkeletonLoader width={40} height={20} borderRadius={8} style={{ marginBottom: 4 }} />
                  <SkeletonLoader width={80} height={12} borderRadius={6} />
                </View>
                <View style={{ alignItems: 'center' }}>
                  <SkeletonLoader width={40} height={20} borderRadius={8} style={{ marginBottom: 4 }} />
                  <SkeletonLoader width={80} height={12} borderRadius={6} />
                </View>
              </View>
              <SkeletonLoader width="100%" height={40} borderRadius={12} />
            </View>
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <SkeletonLoader width={48} height={48} borderRadius={24} style={{ marginRight: 16 }} />
                <View style={{ flex: 1 }}>
                  <SkeletonLoader width="60%" height={16} borderRadius={6} style={{ marginBottom: 6 }} />
                  <SkeletonLoader width="40%" height={14} borderRadius={6} />
                </View>
                <SkeletonLoader width={24} height={24} borderRadius={12} />
              </View>
            ))}
    </View>

        </ScrollView>
      </SafeAreaView>
  );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>{t('tabs.workouts')}</Text>
        </View>

        {renderStatsCard()}
        {renderWeekPlan()}

        <View style={styles.bottomSpacer} />
      </ScrollView>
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
  scrollContent: {
    paddingBottom: scaleHeight(40),
    paddingHorizontal: scaleWidth(8),
  },
  header: {
    paddingHorizontal: getAdaptivePadding(),
    paddingTop: scaleHeight(20),
    paddingBottom: scaleHeight(16),
  },
  pageTitle: {
    fontSize: scaleFont(32),
    fontWeight: '800',
    color: COLORS.text,
  },
  editIconButton: {
    width: getAdaptiveIconSize(36),
    height: getAdaptiveIconSize(36),
    borderRadius: getAdaptiveIconSize(18),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(2) },
    shadowOpacity: 0.08,
    shadowRadius: scaleSize(6),
  },
  weekPlanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleHeight(16),
  },
  weekPlanHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleSize(10),
  },
  programInfoContainer: {
    marginBottom: 20,
    gap: 12,
  },
  programInfoCards: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  programInfoCard: {
    flex: 1,
    borderRadius: getAdaptiveBorderRadius(18),
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(249, 115, 22, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(2) },
    shadowOpacity: 0.05,
    shadowRadius: scaleSize(8),
    elevation: 2,
    minWidth: '48%',
  },
  programInfoCardGradient: {
    padding: getAdaptivePadding(),
    minHeight: getAdaptiveCardHeight(90),
    justifyContent: 'center',
    width: '100%',
  },
  programInfoCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  programInfoNumber: {
    fontSize: getAdaptiveFontSize(28),
    fontWeight: '900',
    color: '#F97316',
    marginBottom: scaleHeight(4),
    letterSpacing: -0.5,
  },
  programInfoNumberBlue: {
    color: '#2563EB',
    fontSize: getAdaptiveFontSize(18),
  },
  programInfoText: {
    fontSize: getAdaptiveFontSize(12),
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: getAdaptiveFontSize(16),
    fontWeight: '600',
  },
  changeProgramButton: {
    borderRadius: getAdaptiveBorderRadius(16),
  },
  changeProgramButtonGradient: {
    paddingVertical: scaleHeight(16),
    paddingHorizontal: scaleWidth(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeProgramButtonText: {
    fontSize: getAdaptiveFontSize(15),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scaleSize(24),
    padding: scaleSize(18),
    marginHorizontal: 0,
    marginBottom: scaleHeight(16),
    borderWidth: 1,
    borderColor: 'rgba(249,250,251,0.18)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(8) },
    shadowOpacity: 0.06,
    shadowRadius: scaleSize(16),
    elevation: 3,
    width: '100%',
    alignSelf: 'stretch',
  },
  cardTitle: {
    fontSize: scaleFont(20),
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  weekDaysContainer: {
    gap: scaleHeight(16),
    width: '100%',
  },
  dayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: scaleHeight(26),
    paddingHorizontal: scaleWidth(12),
    minHeight: getAdaptiveCardHeight(130),
    width: '100%',
  },
  dayItemToday: {
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
    marginHorizontal: 0,
    paddingHorizontal: scaleWidth(18),
    borderRadius: scaleSize(18),
    borderBottomWidth: 0,
    borderLeftWidth: scaleWidth(4),
    borderLeftColor: '#F97316',
    // marginBottom: scaleHeight(8),
    // marginTop: scaleHeight(8),
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: scaleHeight(2) },
    shadowOpacity: 0.1,
    shadowRadius: scaleSize(8),
    elevation: 3,
  },
  dayItemTodayCompleted: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    // marginHorizontal: scaleWidth(-18),
    paddingHorizontal: scaleWidth(18),
    borderRadius: scaleSize(18),
    borderBottomWidth: 0,
    borderLeftWidth: scaleWidth(4),
    borderLeftColor: '#10B981',
    // marginBottom: scaleHeight(8),
    // marginTop: scaleHeight(8),
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: scaleHeight(4) },
    shadowOpacity: 0.35,
    shadowRadius: scaleSize(10),
    elevation: 6,
  },
  dayItemRest: {
    opacity: 0.5,
  },
  dayItemLast: {
    borderBottomWidth: 0,
  },
  dayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dayCircle: {
    width: getAdaptiveIconSize(56),
    height: getAdaptiveIconSize(56),
    borderRadius: getAdaptiveIconSize(28),
    backgroundColor: 'rgba(15, 23, 42, 0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scaleWidth(16),
    borderWidth: scaleSize(2.5),
    borderColor: 'rgba(249, 250, 251, 0.25)',
  },
  dayCircleCompleted: {
    backgroundColor: '#10B981',
    borderColor: 'rgba(16, 185, 129, 0.3)',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  dayCircleToday: {
    backgroundColor: '#F97316',
    borderColor: 'rgba(249, 115, 22, 0.4)',
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  dayCircleRest: {
    backgroundColor: '#F0F0F0',
  },
  checkmark: {
    fontSize: scaleFont(24),
    color: '#ECFDF5',
    fontWeight: '700',
  },
  dayText: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  dayTextToday: {
    color: '#FFFFFF',
  },
  dayInfo: {
    flex: 1,
    minWidth: 0,
  },
  dayName: {
    fontSize: scaleFont(17),
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: scaleHeight(6),
    letterSpacing: -0.2,
  },
  dayNameToday: {
    color: '#F97316',
  },
  dayNameRest: {
    color: '#9CA3AF',
    fontWeight: '500',
  },
  dayMetaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  dayDurationBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.18)',
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
    borderRadius: scaleSize(8),
    borderWidth: 1,
    borderColor: 'rgba(249, 250, 251, 0.3)',
  },
  dayDuration: {
    fontSize: scaleFont(12),
    color: '#F9FAFB',
    fontWeight: '700',
  },
  dayDateBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.24)',
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
    borderRadius: scaleSize(8),
    borderWidth: 1,
    borderColor: 'rgba(249, 250, 251, 0.24)',
  },
  dayDateText: {
    fontSize: scaleFont(12),
    color: '#E5E7EB',
    fontWeight: '600',
  },
  dayBackground: {
    borderRadius: 18,
    marginHorizontal: 0,
    marginBottom: 0,
    overflow: 'hidden',
    width: '100%',
  },
  dayBackgroundImage: {
    resizeMode: 'cover',
  },
  dayBackgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  dayFocusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    marginBottom: scaleHeight(6),
  },
  dayFocusText: {
    fontSize: scaleFont(11),
    fontWeight: '600',
    color: '#E5E7EB',
    letterSpacing: 0.2,
  },
  playButtonContainer: {
    width: getAdaptiveIconSize(56),
    height: getAdaptiveIconSize(56),
    borderRadius: getAdaptiveIconSize(28),
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonGradient: {
    width: getAdaptiveIconSize(56),
    height: getAdaptiveIconSize(56),
    borderRadius: getAdaptiveIconSize(28),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: scaleHeight(4) },
    shadowOpacity: 0.4,
    shadowRadius: scaleSize(10),
  },
  tryOtherButton: {
    marginTop: scaleHeight(16),
    borderRadius: scaleSize(18),
    overflow: 'hidden',
  },
  tryOtherButtonGradient: {
    paddingVertical: scaleHeight(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  tryOtherButtonText: {
    fontSize: scaleFont(15),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dayIntensityBadge: {
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
    borderRadius: getAdaptiveBorderRadius(8),
    borderWidth: 1,
  },
  dayIntensityHigh: {
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
    borderColor: 'rgba(249, 115, 22, 0.3)',
  },
  dayIntensityMedium: {
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
    borderColor: 'rgba(37, 99, 235, 0.3)',
  },
  dayIntensityLow: {
    backgroundColor: 'rgba(156, 163, 175, 0.15)',
    borderColor: 'rgba(156, 163, 175, 0.3)',
  },
  dayIntensityText: {
    fontSize: getAdaptiveFontSize(11),
    fontWeight: '700',
    color: COLORS.text,
  },
  dayDurationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: getAdaptiveGap(6),
  },
  chevronContainer: {
    width: getAdaptiveIconSize(36),
    height: getAdaptiveIconSize(36),
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: scaleWidth(8),
  },
  chevronCircle: {
    width: getAdaptiveIconSize(32),
    height: getAdaptiveIconSize(32),
    borderRadius: getAdaptiveIconSize(16),
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevron: {
    fontSize: getAdaptiveFontSize(22),
    color: '#F97316',
    fontWeight: '800',
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scaleSize(24),
    padding: scaleSize(18),
    marginHorizontal: 0,
    marginBottom: scaleHeight(16),
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(8) },
    shadowOpacity: 0.06,
    shadowRadius: scaleSize(16),
    elevation: 3,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleHeight(20),
  },
  statsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleSize(10),
  },
  statsContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(16),
    width: '100%',
  },
  statsProgress: {
    flex: 0.9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsInfo: {
    flex: 1,
    gap: scaleHeight(12),
  },
  statsIconContainer: {
    width: getAdaptiveIconSize(36),
    height: getAdaptiveIconSize(36),
    borderRadius: getAdaptiveIconSize(18),
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsCardTitle: {
    fontSize: scaleFont(20),
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  chartContainer: {
    marginBottom: scaleHeight(24),
    alignItems: 'center',
  },
  chart: {
    marginVertical: scaleHeight(8),
  },
  circleWrapper: {
    width: '100%',
    alignItems: 'center',
    marginBottom: scaleHeight(16),
  },
  circleCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  circleValue: {
    fontSize: scaleFont(28),
    fontWeight: '800',
  },
  circleLabel: {
    marginTop: 4,
    fontSize: scaleFont(12.5),
    fontWeight: '700',
    color: COLORS.textLight,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: getAdaptiveGap(12),
    flexWrap: 'wrap',
    width: '100%',
  },
  infoBlock: {
    backgroundColor: 'rgba(15, 23, 42, 0.02)',
    borderRadius: scaleSize(16),
    padding: scaleSize(14),
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.06)',
    gap: scaleHeight(6),
  },
  infoBlockSecondary: {
    paddingVertical: scaleHeight(12),
  },
  infoLabel: {
    fontSize: scaleFont(12.5),
    fontWeight: '700',
    color: COLORS.textLight,
    letterSpacing: 0.2,
  },
  infoValue: {
    fontSize: scaleFont(28),
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  infoSubtext: {
    fontSize: scaleFont(11),
    color: '#6B7280',
    fontWeight: '600',
  },
  focusChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scaleWidth(8),
    marginTop: scaleHeight(4),
  },
  focusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(6),
    borderRadius: 999,
    borderWidth: 1,
  },
  focusDot: {
    width: scaleSize(8),
    height: scaleSize(8),
    borderRadius: scaleSize(4),
    marginRight: scaleWidth(8),
  },
  focusChipText: {
    fontSize: scaleFont(12.5),
    fontWeight: '700',
    color: COLORS.text,
  },
  statCard: {
    flex: 1,
    minWidth: '49%',
    flexBasis: '49%',
    backgroundColor: '#F8F9FA',
    borderRadius: scaleSize(16),
    padding: scaleSize(16),
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.05)',
  },
  statCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(12),
  },
  statCardMerged: {
    width: '100%',
  },
  statTextColumn: {
    flex: 1,
    minWidth: 0,
    gap: scaleHeight(4),
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: scaleWidth(8),
  },
  statIconContainer: {
    width: getAdaptiveIconSize(40),
    height: getAdaptiveIconSize(40),
    borderRadius: getAdaptiveIconSize(20),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scaleHeight(12),
  },
  statIconContainerLarge: {
    marginBottom: 0,
  },
  statValue: {
    fontSize: scaleFont(24),
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: scaleHeight(4),
    textAlign: 'left',
    flexWrap: 'wrap',
    width: '100%',
    flexShrink: 1,
  },
  statLabel: {
    fontSize: scaleFont(12.5),
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: scaleHeight(2),
    textAlign: 'left',
    width: '100%',
    flexShrink: 1,
  },
  statLabelTight: {
    marginBottom: 0,
  },
  statSubtext: {
    fontSize: scaleFont(10),
    color: COLORS.textLight,
    textAlign: 'left',
    lineHeight: scaleFont(12),
    width: '100%',
    flexShrink: 1,
  },
  bottomSpacer: {
    height: scaleHeight(100),
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: getAdaptiveBorderRadius(20),
    padding: getAdaptivePadding(),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(2) },
    shadowOpacity: 0.05,
    shadowRadius: scaleSize(8),
    elevation: 2,
  },
});

export default WorkoutsMainScreen;

