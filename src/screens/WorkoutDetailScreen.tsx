import React, { useMemo, useState, useEffect, useRef } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  PanResponder,
  Dimensions,
  Modal,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { WEEKLY_WORKOUT_PLAN, WorkoutDay } from '../data/workoutPlan';
import ExerciseThumbnail from '../components/ExerciseThumbnail';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GeneratedWorkout, apiService, WorkoutByDateResponse } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { capitalizeFirst, shouldShowEquipment } from '../utils/textFormatter';
import { useLanguage } from '../context/LanguageContext';
import EmojiFireworks from '../components/EmojiFireworks';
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
  getAdaptiveListItemHeight,
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
} from '../utils/responsive';

interface WorkoutDetailScreenProps {
  navigation: any;
  route: {
    params: {
      workoutId: string;
    };
  };
}

const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.6; // 60% экрана для завершения

const WorkoutDetailScreen = ({ navigation, route }: WorkoutDetailScreenProps) => {
  const [workouts, setWorkouts] = useState<WorkoutDay[]>(WEEKLY_WORKOUT_PLAN);
  const [isLoading, setIsLoading] = useState(true);
  const [workout, setWorkout] = useState<WorkoutDay | null>(null);
  const [isHomeWorkout, setIsHomeWorkout] = useState(false);
  const [hasEquipmentInExercises, setHasEquipmentInExercises] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showFireworks, setShowFireworks] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const { authToken } = useOnboarding();
  const { t } = useLanguage();
  
  // Анимации для свайпа
  const swipeAnim = useRef(new Animated.Value(0)).current;
  const swipeOpacity = useRef(new Animated.Value(0)).current;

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
    return `${minutes} мин`;
  };

  const estimateCalories = (exerciseCount: number, level: string): number => {
    const baseCalories = exerciseCount * 50;
    const levelMultiplier = level.includes('beginner') ? 0.8 : level.includes('advanced') ? 1.2 : 1;
    return Math.round(baseCalories * levelMultiplier);
  };

  useEffect(() => {
    const loadWorkout = async () => {
      try {
        setIsLoading(true);
        
        // Загружаем данные опроса для проверки локации тренировки
        try {
          const surveyDataStr = await AsyncStorage.getItem('workout_survey_data');
          if (surveyDataStr) {
            const surveyData = JSON.parse(surveyDataStr);
            const location = surveyData.workoutLocation?.toLowerCase();
            setIsHomeWorkout(location === 'home' || location === 'дома');
          }
        } catch (error) {
          console.error('Error loading survey data:', error);
        }
        
        // Если передан workoutId, который начинается с "workout-" и содержит дату
        const workoutId = route.params?.workoutId;
        const dateString = getWorkoutDate();

        // Пробуем сначала загрузить тренировку по дате через новый endpoint /workout/exercises/:date
        if (dateString && authToken) {
            let response = await apiService.getWorkoutExercisesByDate(authToken, dateString);
          // Если не получилось, используем старый endpoint /workout/day/:date
            if (!response.success) {
              response = await apiService.getWorkoutByDate(authToken, dateString);
            }
            
            if (response.success && response.data) {
            const raw: any = response.data;
            const dayData = raw?.data || raw;
            const exercisesFromApi = dayData.exercises || [];

            const durationValue = dayData.duration ?? calculateDuration(exercisesFromApi);
            const duration =
              typeof durationValue === 'number'
                ? `${durationValue} мин`
                : String(durationValue);

            const completedRaw = (dayData as any).completed;
            const completed = completedRaw === true;
            setIsCompleted(completed);
              
              const workoutDay: WorkoutDay = {
                id: workoutId,
                day: getDayName(new Date(dateString).getDay()),
              label: dayData.workoutTitle,
              focus: dayData.focus || '',
              duration,
              intensity: dayData.level ? mapLevelToIntensity(dayData.level) : 'средняя',
              calories: estimateCalories(exercisesFromApi.length, dayData.level || ''),
              exercises: exercisesFromApi.map((ex: any, index: number) => ({
                id: `exercise-${ex.id ?? index}`,
                  name: capitalizeFirst(ex.title),
                  description: ex.description ? capitalizeFirst(ex.description) : '',
                sets: ex.sets ?? 3,
                reps:
                  ex.reps !== undefined && ex.reps !== null
                    ? String(ex.reps)
                    : ex.duration && ex.duration.type === 'reps'
                      ? String(ex.duration.value)
                      : '10-12',
                rest: `${ex.restTime || 60} сек`,
                  equipment: ex.equipment ? capitalizeFirst(ex.equipment) : '',
                  tips: [],
                video: ex.video || ex.videoUrl || ex.video_url || '',
                exerciseId: ex.id,
                })),
                isRest: false,
              };
              
              setWorkout(workoutDay);
            const hasEquipment = workoutDay.exercises.some(
              (ex) => ex.equipment && shouldShowEquipment(ex.equipment)
              );
              setHasEquipmentInExercises(hasEquipment);
              setIsLoading(false);
              return;
          }
        }
        
        // Если не получилось через API, загружаем из сохраненных данных
        const storedWorkouts = await AsyncStorage.getItem('generated_workouts');
        if (storedWorkouts) {
          const parsedWorkouts: GeneratedWorkout[] = JSON.parse(storedWorkouts);
          const convertedWorkouts: WorkoutDay[] = parsedWorkouts.map((workout, index) => {
            let intensity: 'низкая' | 'средняя' | 'высокая' = 'средняя';
            const intensityLower = workout.intensity?.toLowerCase() || '';
            if (intensityLower.includes('низк') || intensityLower.includes('low') || intensityLower.includes('beginner')) {
              intensity = 'низкая';
            } else if (intensityLower.includes('высок') || intensityLower.includes('high') || intensityLower.includes('advanced')) {
              intensity = 'высокая';
            }

            return {
              id: workout.id || `workout-${index}`,
              day: workout.day || 'Понедельник',
              label: workout.label,
              focus: workout.focus || '',
              duration: workout.duration,
              intensity,
              calories: workout.calories,
              exercises: workout.exercises.map((ex, exIndex) => ({
                id: ex.id || `exercise-${index}-${exIndex}`,
                name: ex.name,
                description: ex.description || '',
                sets: ex.sets,
                reps: ex.reps,
                rest: ex.rest || '60 сек',
                tempo: ex.tempo,
                equipment: ex.equipment,
                tips: ex.tips || [],
              })),
              isRest: workout.isRest,
            };
          });
          
          setWorkouts(convertedWorkouts);
          
          // Находим нужную тренировку
          const foundWorkout = convertedWorkouts.find((day) => day.id === workoutId);
          if (foundWorkout) {
            setWorkout(foundWorkout);
            // Проверяем, есть ли в упражнениях инвентарь
            const hasEquipment = foundWorkout.exercises.some(ex => 
              ex.equipment && shouldShowEquipment(ex.equipment)
            );
            setHasEquipmentInExercises(hasEquipment);
          } else {
            // Если не найдена, используем первую доступную
            const firstWorkout = convertedWorkouts.find(w => !w.isRest);
            if (firstWorkout) {
              setWorkout(firstWorkout);
              const hasEquipment = firstWorkout.exercises.some(ex => 
                ex.equipment && shouldShowEquipment(ex.equipment)
              );
              setHasEquipmentInExercises(hasEquipment);
            } else {
              // Используем моковые данные
              const mockWorkout = WEEKLY_WORKOUT_PLAN.find((day) => day.id === workoutId);
              if (mockWorkout) {
                setWorkout(mockWorkout);
                const hasEquipment = mockWorkout.exercises.some(ex => 
                  ex.equipment && shouldShowEquipment(ex.equipment)
                );
                setHasEquipmentInExercises(hasEquipment);
              }
            }
          }
        } else {
          // Нет сохраненных данных - используем моковые
          const mockWorkout = WEEKLY_WORKOUT_PLAN.find((day) => day.id === workoutId);
          if (mockWorkout) {
            setWorkout(mockWorkout);
            const hasEquipment = mockWorkout.exercises.some(ex => 
              ex.equipment && shouldShowEquipment(ex.equipment)
            );
            setHasEquipmentInExercises(hasEquipment);
          }
        }
      } catch (error) {
        console.error('Error loading workout:', error);
        // В случае ошибки используем моковые данные
        const mockWorkout = WEEKLY_WORKOUT_PLAN.find((day) => day.id === route.params?.workoutId);
        if (mockWorkout) {
          setWorkout(mockWorkout);
          const hasEquipment = mockWorkout.exercises.some(ex => 
            ex.equipment && shouldShowEquipment(ex.equipment)
          );
          setHasEquipmentInExercises(hasEquipment);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadWorkout();
  }, [route.params?.workoutId, authToken]);

  // При загрузке экрана помечаем тренировку как выполненную,
  // если дата уже есть в локальном списке completed_workouts
  useEffect(() => {
    const syncCompletedFromStorage = async () => {
      try {
        const workoutDate = getWorkoutDate();
        if (!workoutDate) return;
        const stored = await AsyncStorage.getItem('completed_workouts');
        const parsed: string[] = stored ? JSON.parse(stored) : [];
        if (parsed.includes(workoutDate)) {
          setIsCompleted(true);
        }
      } catch (e) {
        console.error('Failed to sync completed flag from storage:', e);
      }
    };

    syncCompletedFromStorage();
  }, [route.params?.workoutId]);

  // Извлекаем дату тренировки: сначала из параметров навигации, потом из workoutId
  const getWorkoutDate = (): string | null => {
    const params: any = route.params || {};
    if (params.workoutDate) {
      return params.workoutDate as string;
    }

    const workoutId = params.workoutId as string | undefined;
    if (workoutId && workoutId.includes('workout-') && workoutId.includes('-')) {
      const dateMatch = workoutId.match(/(\d{4}-\d{2}-\d{2})/);
      if (dateMatch) {
        return dateMatch[1];
      }
    }
    return null;
  };

  const handleCompleteWorkout = async () => {
    if (isCompleting || isCompleted) return;
    
    setIsCompleting(true);
    const workoutDate = getWorkoutDate();
    
    if (!workoutDate || !authToken) {
      Alert.alert(
        t('workouts.complete.error') as string,
        t('workouts.complete.errorDesc') as string
      );
      setIsCompleting(false);
      return;
    }

    try {
      // Отправляем запрос на завершение тренировки
      const response = await apiService.completeWorkout(authToken, workoutDate, {
        completed: true,
        exercises: [], // Пустой массив, так как просто отмечаем как выполненную
      });

      if (response.success) {
        // Отмечаем тренировку как завершенную
        setIsCompleted(true);
        // Сохраняем дату завершенной тренировки локально, чтобы подсветить день в расписании
        try {
          const existingStr = await AsyncStorage.getItem('completed_workouts');
          const existing: string[] = existingStr ? JSON.parse(existingStr) : [];
          if (!existing.includes(workoutDate)) {
            const updated = [...existing, workoutDate];
            await AsyncStorage.setItem('completed_workouts', JSON.stringify(updated));
          }
        } catch (e) {
          console.error('Failed to persist completed workout date:', e);
        }

        // Подтягиваем обновленный completion-range, чтобы график сразу обновился при возврате
        try {
          const today = new Date();
          const start = new Date(today.getFullYear(), today.getMonth(), 1);
          const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
          const startStr = start.toISOString().slice(0, 10);
          const endStr = end.toISOString().slice(0, 10);
          const rangeRes = await apiService.getWorkoutCompletionRange(authToken, startStr, endStr);
          console.log('📈 completionRange refreshed after complete:', JSON.stringify(rangeRes, null, 2));
        } catch (e) {
          console.error('Failed to refresh completion range after complete:', e);
        }
        
        // Показываем фейерверки и поздравление
        setShowFireworks(true);
        setShowCelebration(true);
        
        // Чуть более ранний переход на страницу тренировок,
        // чтобы ощущалось быстрее (оставляем фейерверки, но навигация не затягивается)
        setTimeout(() => {
          setShowFireworks(false);
          setShowCelebration(false);
          navigation.navigate('Main', {
            screen: 'Workouts',
          });
        }, 1600);
      } else {
        Alert.alert(
          t('workouts.complete.error') as string,
          response.error || (t('workouts.complete.errorDesc') as string)
        );
        setIsCompleting(false);
        // Возвращаем свайп в исходное положение
        Animated.parallel([
          Animated.spring(swipeAnim, {
            toValue: 0,
            useNativeDriver: true,
          }),
          Animated.timing(swipeOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }
    } catch (error: any) {
      console.error('Ошибка завершения тренировки:', error);
      Alert.alert(
        t('workouts.complete.error') as string,
        t('workouts.complete.errorDesc') as string
      );
      setIsCompleting(false);
      // Возвращаем свайп в исходное положение
      Animated.parallel([
        Animated.spring(swipeAnim, {
          toValue: 0,
          useNativeDriver: true,
        }),
        Animated.timing(swipeOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  // PanResponder для свайпа завершения тренировки
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isCompleting && !isCompleted,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Только горизонтальный свайп слева направо
        if (isCompleting || isCompleted) return false;
        return Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && gestureState.dx > 10;
      },
      onPanResponderGrant: () => {
        if (!isCompleting && !isCompleted) {
          swipeOpacity.setValue(1);
        }
      },
      onPanResponderMove: (_, gestureState) => {
        if (!isCompleting && !isCompleted) {
          const clampedDx = Math.max(0, Math.min(gestureState.dx, SCREEN_WIDTH));
          swipeAnim.setValue(clampedDx);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (isCompleting || isCompleted) return;
        
        if (gestureState.dx >= SWIPE_THRESHOLD) {
          handleCompleteWorkout();
        } else {
          // Возвращаем в исходное положение
          Animated.parallel([
            Animated.spring(swipeAnim, {
              toValue: 0,
              useNativeDriver: true,
            }),
            Animated.timing(swipeOpacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
      onPanResponderTerminate: () => {
        if (!isCompleting && !isCompleted) {
          Animated.parallel([
            Animated.spring(swipeAnim, {
              toValue: 0,
              useNativeDriver: true,
            }),
            Animated.timing(swipeOpacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
    })
  ).current;

  const handleExercisePress = (exercise: WorkoutDay['exercises'][number]) => {
    console.log('Navigating to exercise video:', {
      id: exercise.id,
      name: exercise.name,
      video: exercise.video,
    });
    
    const workoutDate = getWorkoutDate();
    
    navigation.navigate('ExerciseVideo', {
      exercise,
      workoutTitle: workout.label,
      workoutDate,
    });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Skeleton для заголовка */}
          <View style={styles.header}>
            <SkeletonLoader width={40} height={40} borderRadius={20} />
            <View style={styles.headerTextContainer}>
              <SkeletonLoader width={100} height={14} borderRadius={6} style={{ marginBottom: 8 }} />
              <SkeletonLoader width={200} height={28} borderRadius={8} />
            </View>
            <SkeletonLoader width={40} height={40} borderRadius={20} />
          </View>

          {/* Skeleton для мета-карточки */}
          <View style={styles.skeletonCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <SkeletonLoader width={80} height={18} borderRadius={8} />
              <SkeletonLoader width={80} height={18} borderRadius={8} />
              <SkeletonLoader width={80} height={18} borderRadius={8} />
            </View>
          </View>

          {/* Skeleton для упражнений */}
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                <SkeletonLoader width={36} height={36} borderRadius={18} style={{ marginRight: 12 }} />
                <View style={{ flex: 1 }}>
                  <SkeletonLoader width="80%" height={16} borderRadius={6} style={{ marginBottom: 8 }} />
                  <SkeletonLoader width="60%" height={13} borderRadius={6} style={{ marginBottom: 8 }} />
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <SkeletonLoader width={80} height={24} borderRadius={10} />
                    <SkeletonLoader width={100} height={24} borderRadius={10} />
                    <SkeletonLoader width={70} height={24} borderRadius={10} />
                  </View>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!workout) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={[styles.scrollContent, { alignItems: 'center', justifyContent: 'center', flex: 1 }]}>
          <Text style={styles.title}>Тренировка не найдена</Text>
          <TouchableOpacity
            style={[styles.completeButton, { marginTop: 16 }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.completeButtonText}>Назад</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.dayText}>{workout.day}</Text>
            <View style={styles.titleRow}>
            <Text style={styles.title}>{workout.label}</Text>
              <Text style={styles.durationText}>{workout.duration}</Text>
            </View>
          </View>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Упражнения</Text>
          <Text style={styles.sectionSubtitle}>
            {workout.exercises.length} упражнений • придерживайтесь указанных пауз и темпа
          </Text>

          {/* Заметка о замене инвентаря для домашних тренировок */}
          {isHomeWorkout && hasEquipmentInExercises && (
            <View style={styles.equipmentTipContainer}>
              <Text style={styles.equipmentTipIcon}>💡</Text>
              <View style={styles.equipmentTipContent}>
                <Text style={styles.equipmentTipTitle}>Нет нужного инвентаря?</Text>
                <Text style={styles.equipmentTipText}>
                  Не переживайте! Вы можете заменить любой инвентарь на подручные средства: сумку с бутылкой воды, рюкзак с книгами или полотенце. Главное — правильная техника выполнения упражнений.
                </Text>
              </View>
            </View>
          )}

          {workout.exercises.map((exercise, index) => (
            <TouchableOpacity
              key={exercise.id}
              style={styles.exerciseItem}
              activeOpacity={0.8}
              onPress={() => handleExercisePress(exercise)}
            >
              <View style={styles.exerciseThumbnailWrapper}>
                <ExerciseThumbnail
                  exerciseId={exercise.id}
                  width={64}
                  height={90}
                  borderRadius={10}
                  fallbackNumber={index + 1}
                  video={exercise.video}
                />
              </View>
              <View style={styles.exerciseInfo}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseDescription}>{exercise.description}</Text>

                <View style={styles.exerciseMetaRow}>
                  <View style={styles.exerciseMetaPill}>
                    <Text style={styles.exerciseMetaText}>{exercise.sets} {t('workouts.exercise.sets') as string}</Text>
                  </View>
                  <View style={styles.exerciseMetaPill}>
                    <Text style={styles.exerciseMetaText}>{exercise.reps} {t('workouts.exercise.reps') as string}</Text>
                  </View>
                  <View style={styles.exerciseMetaPill}>
                    <Text style={styles.exerciseMetaText}>{exercise.rest} {t('workouts.exercise.rest') as string}</Text>
                  </View>
                </View>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Индикатор завершенности */}
        {isCompleted && (
          <View style={styles.completedBanner}>
            <Text style={styles.completedBannerText}>✓ {t('workouts.complete.completed') as string}</Text>
          </View>
        )}

        {/* Кнопка завершения тренировки */}
        <View style={styles.completeContainer}>
          <Text style={styles.completeInfoText}>
            {isCompleted
              ? (t('workouts.complete.completed') as string)
              : (t('workouts.complete.swipeHint') as string)}
          </Text>
          <TouchableOpacity
            style={[
              styles.completeButton,
              (isCompleting || isCompleted) && styles.completeButtonDisabled,
            ]}
            onPress={handleCompleteWorkout}
            activeOpacity={0.8}
            disabled={isCompleting || isCompleted}
          >
            <Text style={styles.completeButtonText}>
              {isCompleted
                ? (t('workouts.complete.completed') as string)
                : isCompleting
                  ? (t('workouts.complete.completing') as string)
                  : (t('workouts.complete.swipeToComplete') as string)}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Эмодзи-фейерверки по экрану */}
      {showFireworks && <EmojiFireworks active={showFireworks} duration={2200} />}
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: getAdaptivePadding(),
    paddingTop: scaleHeight(12),
    paddingBottom: scaleHeight(8),
  },
  backButton: {
    width: getAdaptiveIconSize(40),
    height: getAdaptiveIconSize(40),
    borderRadius: getAdaptiveIconSize(20),
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: getAdaptiveFontSize(24),
    color: COLORS.text,
    fontWeight: '300',
  },
  headerText: {
    flex: 1,
    paddingHorizontal: scaleWidth(12),
  },
  dayText: {
    fontSize: getAdaptiveFontSize(12),
    textTransform: 'uppercase',
    color: COLORS.textLight,
    marginBottom: scaleHeight(4),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  title: {
    fontSize: getAdaptiveFontSize(20),
    fontWeight: '900',
    color: COLORS.text,
    marginRight: scaleWidth(8),
  },
  durationText: {
    fontSize: getAdaptiveFontSize(13),
    fontWeight: '400',
    color: COLORS.textLight,
  },
  placeholder: {
    width: getAdaptiveIconSize(40),
  },
  metaCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    marginHorizontal: getAdaptiveMargin(),
    borderRadius: getAdaptiveBorderRadius(20),
    paddingVertical: scaleHeight(18),
    marginBottom: scaleHeight(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(2) },
    shadowOpacity: 0.05,
    shadowRadius: scaleSize(8),
    elevation: 2,
  },
  metaItem: {
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: getAdaptiveFontSize(12),
    color: COLORS.textLight,
    textTransform: 'uppercase',
    marginBottom: scaleHeight(6),
  },
  metaValue: {
    fontSize: getAdaptiveFontSize(16),
    fontWeight: '700',
    color: COLORS.text,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: getAdaptiveBorderRadius(20),
    marginHorizontal: getAdaptiveMargin(),
    padding: getAdaptivePadding(),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(2) },
    shadowOpacity: 0.05,
    shadowRadius: scaleSize(8),
    elevation: 2,
  },
  sectionTitle: {
    fontSize: getAdaptiveFontSize(20),
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: getAdaptiveFontSize(13),
    color: COLORS.textLight,
    marginTop: scaleHeight(4),
    marginBottom: scaleHeight(16),
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: getAdaptiveListItemHeight(16),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F1',
  },
  exerciseThumbnailWrapper: {
    marginRight: scaleWidth(16),
    width: getAdaptiveIconSize(64),
    height: getAdaptiveIconSize(80),
  },
  exerciseIndex: {
    width: getAdaptiveIconSize(36),
    height: getAdaptiveIconSize(36),
    borderRadius: getAdaptiveIconSize(18),
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scaleWidth(12),
  },
  exerciseIndexText: {
    fontSize: getAdaptiveFontSize(16),
    fontWeight: '700',
    color: COLORS.text,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: getAdaptiveFontSize(15),
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 0,
    // display: 'none'
  },
  exerciseDescription: {
    fontSize: getAdaptiveFontSize(12),
    color: COLORS.textLight,
    marginBottom: 0,
  },
  exerciseMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: getAdaptiveGap(8),
    marginBottom: 0,
  },
  exerciseMetaPill: {
    backgroundColor: '#F5F5F5',
    borderRadius: getAdaptiveBorderRadius(10),
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
  },
  exerciseMetaText: {
    fontSize: getAdaptiveFontSize(11),
    color: COLORS.text,
  },
  equipmentText: {
    fontSize: getAdaptiveFontSize(13),
    color: COLORS.textLight,
  },
  chevron: {
    fontSize: getAdaptiveFontSize(22),
    color: COLORS.textLight,
    marginLeft: scaleWidth(12),
  },
  headerTextContainer: {
    flex: 1,
    paddingHorizontal: scaleWidth(12),
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: getAdaptiveBorderRadius(20),
    padding: getAdaptivePadding(),
    marginHorizontal: getAdaptiveMargin(),
    marginBottom: scaleHeight(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scaleHeight(2) },
    shadowOpacity: 0.05,
    shadowRadius: scaleSize(8),
    elevation: 2,
  },
  equipmentTipContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF7ED',
    borderRadius: getAdaptiveBorderRadius(16),
    padding: getAdaptivePadding(),
    marginBottom: scaleHeight(20),
    borderLeftWidth: scaleWidth(4),
    borderLeftColor: '#F97316',
    ...Platform.select({
      android: {
        alignItems: 'flex-start',
      },
    }),
  },
  equipmentTipIcon: {
    fontSize: getAdaptiveFontSize(24),
    ...Platform.select({
      ios: {
        marginRight: scaleWidth(12),
      },
      android: {
        marginRight: scaleWidth(6),
        fontSize: getAdaptiveFontSize(20),
      },
      web: {
        marginRight: scaleWidth(12),
      },
    }),
  },
  equipmentTipContent: {
    flex: 1,
  },
  equipmentTipTitle: {
    fontSize: getAdaptiveFontSize(15),
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: scaleHeight(6),
    ...Platform.select({
      android: {
        marginBottom: scaleHeight(4),
      },
    }),
  },
  equipmentTipText: {
    fontSize: getAdaptiveFontSize(13),
    color: '#4B5563',
    lineHeight: getAdaptiveFontSize(18),
    ...Platform.select({
      android: {
        fontSize: getAdaptiveFontSize(13),
        lineHeight: getAdaptiveFontSize(19),
      },
    }),
  },
  completeContainer: {
    marginTop: scaleHeight(24),
    marginBottom: scaleHeight(40),
    marginHorizontal: getAdaptiveMargin(),
  },
  swipeTrack: {
    height: getAdaptiveListItemHeight(64),
    borderRadius: getAdaptiveBorderRadius(32),
    backgroundColor: '#F5F5F5',
    overflow: 'hidden',
    position: 'relative',
  },
  swipeTrackBackground: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 0,
  },
  swipeHint: {
    fontSize: getAdaptiveFontSize(16),
    color: COLORS.textLight,
    fontWeight: '600',
  },
  swipeButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: scaleWidth(80),
    zIndex: 1,
    borderRadius: getAdaptiveBorderRadius(32),
    overflow: 'hidden',
  },
  swipeGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(16),
  },
  swipeButtonText: {
    color: '#FFFFFF',
    fontSize: getAdaptiveFontSize(14),
    fontWeight: '700',
    textAlign: 'center',
  },
  celebrationModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: getAdaptiveBorderRadius(24),
    padding: scaleSize(32),
    alignItems: 'center',
    minWidth: scaleWidth(280),
  },
  celebrationEmoji: {
    fontSize: getAdaptiveFontSize(64),
    marginBottom: scaleHeight(16),
  },
  celebrationTitle: {
    fontSize: getAdaptiveFontSize(28),
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: scaleHeight(8),
    textAlign: 'center',
  },
  celebrationSubtitle: {
    fontSize: getAdaptiveFontSize(16),
    color: COLORS.textLight,
    textAlign: 'center',
  },
  completeInfoText: {
    fontSize: getAdaptiveFontSize(13),
    color: COLORS.textLight,
    textAlign: 'center',
    marginBottom: scaleHeight(12),
  },
  completeButton: {
    borderRadius: getAdaptiveBorderRadius(32),
    backgroundColor: '#111827',
    paddingVertical: scaleHeight(14),
    paddingHorizontal: scaleWidth(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: getAdaptiveFontSize(15),
    fontWeight: '700',
  },
  completedBanner: {
    backgroundColor: '#D1FAE5',
    borderRadius: getAdaptiveBorderRadius(16),
    padding: getAdaptivePadding(),
    marginHorizontal: getAdaptiveMargin(),
    marginTop: scaleHeight(24),
    marginBottom: scaleHeight(40),
    alignItems: 'center',
  },
  completedBannerText: {
    fontSize: getAdaptiveFontSize(15),
    fontWeight: '700',
    color: '#059669',
  },
});

export default WorkoutDetailScreen;

