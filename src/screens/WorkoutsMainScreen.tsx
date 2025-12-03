import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Activity, Calendar, Flame, TrendingUp } from 'lucide-react-native';
import Svg, { Path, Circle, Line, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../constants/colors';
import { WEEKLY_WORKOUT_PLAN, WorkoutDay } from '../data/workoutPlan';
import { GeneratedWorkout, apiService, WorkoutWeekResponse } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { capitalizeFirst } from '../utils/textFormatter';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const WorkoutsMainScreen = ({ navigation }: any) => {
  const { t } = useLanguage();
  const [workoutPlan, setWorkoutPlan] = useState({
    type: 'gym', // 'home', 'gym', 'outdoor'
    frequency: 4, // тренировок в неделю
    goal: 'Похудение',
  });
  const [workouts, setWorkouts] = useState<WorkoutDay[]>(WEEKLY_WORKOUT_PLAN);
  const [isLoading, setIsLoading] = useState(true);
  const [shouldRedirect, setShouldRedirect] = useState(false);
  const { authToken, userProfile } = useOnboarding();

  const hasNavigatedRef = useRef(false);

  // Проверяем флаг "нет программы" ПЕРЕД загрузкой - если есть, сразу на опрос
  useEffect(() => {
    const checkNoProgramFlag = async () => {
      const noProgramFlag = await AsyncStorage.getItem('workout_no_program');
      if (noProgramFlag === 'true') {
        setShouldRedirect(true);
        // Сразу перенаправляем на опрос, не показывая экран тренировок
        const parentNavigator = navigation.getParent();
        if (parentNavigator) {
          parentNavigator.navigate('WorkoutSurvey1');
        } else {
          navigation.navigate('WorkoutSurvey1');
        }
        return;
      }
      setShouldRedirect(false);
    };
    
    checkNoProgramFlag();
  }, [navigation]);

  // Загружаем тренировки: при первом заходе через API, дальше локально
  useEffect(() => {
    const loadWorkouts = async () => {
      try {
        // Проверяем флаг еще раз перед загрузкой
        const noProgramFlag = await AsyncStorage.getItem('workout_no_program');
        if (noProgramFlag === 'true') {
          // Не загружаем тренировки, сразу на опрос
          const parentNavigator = navigation.getParent();
          if (parentNavigator) {
            parentNavigator.navigate('WorkoutSurvey1');
          } else {
            navigation.navigate('WorkoutSurvey1');
          }
          return;
        }
        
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

        // Проверяем, есть ли локально сохраненные данные недели
        const storedWeekData = await AsyncStorage.getItem('workout_week_data');
        const storedWeekTimestamp = await AsyncStorage.getItem('workout_week_timestamp');
        
        // Если есть локальные данные и они свежие (менее 24 часов), используем их
        if (storedWeekData && storedWeekTimestamp) {
          const timestamp = parseInt(storedWeekTimestamp, 10);
          const now = Date.now();
          const hoursDiff = (now - timestamp) / (1000 * 60 * 60);
          
          if (hoursDiff < 24) {
            // Используем локальные данные
            const parsed = JSON.parse(storedWeekData);
            setWorkouts(parsed);
            setIsLoading(false);
            return;
          }
        }

        // Первый заход или данные устарели - загружаем через API
        const today = new Date();
        const monthString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        
        const response = await apiService.getWorkoutWeek(authToken, monthString);
        
        // Проверяем успешность ответа и наличие данных
        if (response.success && response.data && response.data.workouts && Array.isArray(response.data.workouts) && response.data.workouts.length > 0) {
          // Конвертируем данные недели в формат WorkoutDay
          const convertedWorkouts: WorkoutDay[] = response.data.workouts.map((workout) => {
            const workoutDate = new Date(workout.date);
            const dayName = getDayName(workoutDate.getDay());
            return {
              id: `workout-${workout.date}`,
              day: dayName,
              label: workout.workoutTitle,
              focus: workout.focus,
              duration: calculateDuration(workout.exercises || []),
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
                video: ex.video, // Сохраняем URL видео из API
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
          // План тренировок не найден (success: false или data: null) - сохраняем флаг и отправляем на опросник
          console.log('Workout plan not found, redirecting to survey');
          
          // Сохраняем флаг, что у пользователя нет программы
          await AsyncStorage.setItem('workout_no_program', 'true');
          
          setIsLoading(false);
          
          // Сразу отправляем на опросник, не показывая экран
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
        // В случае ошибки используем локальные данные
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

  // Проверяем флаг при каждом фокусе экрана (для повторных заходов)
  useEffect(() => {
    const checkNoProgramOnFocus = async () => {
      const noProgramFlag = await AsyncStorage.getItem('workout_no_program');
      if (noProgramFlag === 'true') {
        setShouldRedirect(true);
        // Сразу перенаправляем на опрос
        const parentNavigator = navigation.getParent();
        if (parentNavigator) {
          parentNavigator.navigate('WorkoutSurvey1');
        } else {
          navigation.navigate('WorkoutSurvey1');
        }
      } else {
        setShouldRedirect(false);
      }
    };

    const unsubscribe = navigation.addListener('focus', checkNoProgramOnFocus);
    
    // Проверяем сразу при монтировании
    checkNoProgramOnFocus();

    return unsubscribe;
  }, [navigation]);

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

  const weekDays = dayNames.map((dayName, index) => {
    // Ищем тренировку для этого дня
    const workout = workouts.find(w => {
      const workoutDate = new Date(w.id.replace('workout-', ''));
      const workoutDayOfWeek = workoutDate.getDay();
      const workoutDayIndex = workoutDayOfWeek === 0 ? 6 : workoutDayOfWeek - 1;
      return workoutDayIndex === index;
    });

    // Если есть тренировка для этого дня
    if (workout) {
      const dateString = workout.id.replace('workout-', '');
      const isCompletedForDate = completedDates.includes(dateString);
      return {
        id: workout.id,
        day: dayNamesShort[index],
        name: workout.label,
        isRest: workout.isRest || false,
        completed: isCompletedForDate,
        isToday: index === todayDayIndex,
        date: dateString,
      };
    }

    // Если нет тренировки - это день отдыха
    return {
      id: `rest-${index}`,
      day: dayNamesShort[index],
      name: 'Отдых',
      isRest: true,
      completed: false,
      isToday: index === todayDayIndex,
      date: null,
    };
  });

  const activeWorkoutsCount = workouts.filter((w) => !w.isRest).length;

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


  const renderWeekPlan = () => (
    <View style={styles.card}>
      <View style={styles.weekPlanHeader}>
        <View style={styles.weekPlanHeaderLeft}>
          <View style={styles.calendarIconContainer}>
            <Calendar size={22} color="#2563EB" strokeWidth={2.5} />
          </View>
          <Text style={styles.cardTitle}>Расписание на неделю</Text>
        </View>
      </View>
      
      {/* Кнопка изменения программы */}
      <TouchableOpacity 
        style={styles.changeProgramButton}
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
        <LinearGradient
          colors={['#F97316', '#FB923C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.changeProgramButtonGradient}
        >
          <Text style={styles.changeProgramButtonText}>Изменить программу</Text>
        </LinearGradient>
      </TouchableOpacity>
      
      <View style={styles.weekDaysContainer}>
        {weekDays.map((item, index) => {
          const workout = workouts.find(w => w.id === item.id);
          const isLast = index === weekDays.length - 1;
          
          return (
        <TouchableOpacity
          key={index}
          style={[
            styles.dayItem,
            item.isToday && !item.completed && styles.dayItemToday,
            item.isToday && item.completed && styles.dayItemTodayCompleted,
            item.isRest && styles.dayItemRest,
            isLast && styles.dayItemLast,
          ]}
          disabled={item.isRest}
          onPress={() => {
            if (!item.isRest) {
              navigation.navigate('WorkoutDetail', { workoutId: item.id });
            }
          }}
              activeOpacity={0.7}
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
                      {workout.intensity && (
                        <View style={[styles.dayIntensityBadge, workout.intensity === 'высокая' ? styles.dayIntensityHigh : workout.intensity === 'средняя' ? styles.dayIntensityMedium : styles.dayIntensityLow]}>
                          <Text style={styles.dayIntensityText}>{workout.intensity}</Text>
                        </View>
                      )}
                    </View>
              )}
            </View>
          </View>
          {!item.isRest && (
                <View style={styles.chevronContainer}>
                  <View style={styles.chevronCircle}>
            <Text style={styles.chevron}>›</Text>
                  </View>
                </View>
          )}
        </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  // Простой график для статистики
  const renderChart = () => {
    const chartWidth = SCREEN_WIDTH - 88; // ширина минус отступы
    const chartHeight = 120;
    const padding = 20;
    const graphWidth = chartWidth - padding * 2;
    const graphHeight = chartHeight - padding * 2;
    
    // Примерные данные для графика (7 дней недели)
    const data = [12, 15, 8, 20, 18, 14, 16];
    const maxValue = Math.max(...data);
    const points = data.map((value, index) => {
      const x = padding + (index / (data.length - 1)) * graphWidth;
      const y = padding + graphHeight - (value / maxValue) * graphHeight;
      return { x, y, value };
    });
    
    // Создаем path для линии графика
    const pathData = points.map((point, index) => {
      return `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`;
    }).join(' ');
    
    return (
      <View style={styles.chartContainer}>
        <Svg width={chartWidth} height={chartHeight} style={styles.chart}>
          {/* Сетка */}
          {[0, 1, 2, 3].map((i) => {
            const y = padding + (i / 3) * graphHeight;
            return (
              <Line
                key={`grid-${i}`}
                x1={padding}
                y1={y}
                x2={padding + graphWidth}
                y2={y}
                stroke="#F0F0F0"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            );
          })}
          
          {/* Линия графика */}
          <Path
            d={pathData}
            fill="none"
            stroke={COLORS.primary}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          
          {/* Точки на графике */}
          {points.map((point, index) => (
            <Circle
              key={`point-${index}`}
              cx={point.x}
              cy={point.y}
              r={4}
              fill={COLORS.primary}
            />
          ))}
          
          {/* Область под графиком (градиент) */}
          <Defs>
            <SvgLinearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#F97316" stopOpacity="0.3" />
              <Stop offset="100%" stopColor="#F97316" stopOpacity="0" />
            </SvgLinearGradient>
          </Defs>
          <Path
            d={`${pathData} L ${points[points.length - 1].x} ${padding + graphHeight} L ${padding} ${padding + graphHeight} Z`}
            fill="url(#chartGradient)"
          />
        </Svg>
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
            <TrendingUp size={22} color="#F97316" strokeWidth={2.5} />
          </View>
          <Text style={styles.statsCardTitle}>
            {t('workouts.main.statsTitle') as string}
          </Text>
        </View>
      </View>
      
      {/* График */}
      {renderChart()}
      
      {/* Статистические метрики */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <LinearGradient
            colors={['rgba(249, 115, 22, 0.15)', 'rgba(249, 115, 22, 0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.statIconContainer}
          >
            <Activity size={22} color="#F97316" strokeWidth={2.5} />
          </LinearGradient>
          <Text style={[styles.statValue, { color: '#F97316' }]}>
            {displayedFrequency}
          </Text>
          <Text style={styles.statLabel} numberOfLines={1}>
            {t('workouts.main.frequencyLabel') as string}
          </Text>
          <Text style={styles.statSubtext} numberOfLines={1}>
            {t('workouts.main.frequencySubtext') as string}
          </Text>
        </View>
        
        <View style={styles.statCard}>
          <LinearGradient
            colors={['rgba(37, 99, 235, 0.15)', 'rgba(37, 99, 235, 0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.statIconContainer}
          >
            <TrendingUp size={22} color="#2563EB" strokeWidth={2.5} />
          </LinearGradient>
          <Text style={[styles.statValue, { color: '#2563EB' }]} numberOfLines={1}>
            {capitalizeFirst(displayedGoal)}
          </Text>
          <Text style={styles.statLabel}>
            {t('workouts.main.goalLabel') as string}
          </Text>
          <Text style={styles.statSubtext}>
            {t('workouts.main.goalSubtext') as string}
          </Text>
        </View>
      </View>
    </View>
  );


  // Если нужно перенаправить на опрос, не показываем экран
  if (shouldRedirect) {
    return null; // Не показываем ничего, идет перенаправление
  }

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
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
  },
  weekPlanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  weekPlanHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  calendarIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  programInfoContainer: {
    marginBottom: 20,
    gap: 12,
  },
  programInfoCards: {
    flexDirection: 'row',
    gap: 12,
  },
  programInfoCard: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(249, 115, 22, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  programInfoCardGradient: {
    padding: 16,
    minHeight: 90,
    justifyContent: 'center',
  },
  programInfoCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  programInfoNumber: {
    fontSize: 28,
    fontWeight: '900',
    color: '#F97316',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  programInfoNumberBlue: {
    color: '#2563EB',
    fontSize: 18,
  },
  programInfoText: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 16,
    fontWeight: '600',
  },
  changeProgramButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  changeProgramButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeProgramButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  weekDaysContainer: {
    gap: 0,
  },
  dayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(65,77,84,0.06)',
    minHeight: 80,
  },
  dayItemToday: {
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
    marginHorizontal: -18,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderBottomWidth: 0,
    borderLeftWidth: 4,
    borderLeftColor: '#F97316',
    marginBottom: 8,
    marginTop: 8,
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  dayItemTodayCompleted: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    marginHorizontal: -18,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderBottomWidth: 0,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    marginBottom: 8,
    marginTop: 8,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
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
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 2.5,
    borderColor: 'rgba(37, 99, 235, 0.2)',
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
    fontSize: 24,
    color: '#ECFDF5',
    fontWeight: '700',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  dayTextToday: {
    color: '#FFFFFF',
  },
  dayInfo: {
    flex: 1,
    minWidth: 0,
  },
  dayName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  dayNameToday: {
    color: '#F97316',
  },
  dayNameRest: {
    color: COLORS.textLight,
    fontWeight: '500',
  },
  dayMetaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  dayDurationBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.2)',
  },
  dayDuration: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '700',
  },
  dayIntensityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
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
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  dayDurationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chevronContainer: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  chevronCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevron: {
    fontSize: 22,
    color: '#F97316',
    fontWeight: '800',
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    marginHorizontal: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  statsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statsIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsCardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  chartContainer: {
    marginBottom: 24,
    alignItems: 'center',
  },
  chart: {
    marginVertical: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.05)',
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  statSubtext: {
    fontSize: 10,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 12,
  },
  bottomSpacer: {
    height: 100,
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
});

export default WorkoutsMainScreen;

