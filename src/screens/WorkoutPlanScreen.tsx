import React, { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { WEEKLY_WORKOUT_PLAN, WorkoutDay } from '../data/workoutPlan';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GeneratedWorkout, apiService, WorkoutByDateResponse } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { capitalizeFirst } from '../utils/textFormatter';

interface WorkoutPlanScreenProps {
  navigation: any;
}

const WorkoutPlanScreen = ({ navigation }: WorkoutPlanScreenProps) => {
  const [workouts, setWorkouts] = useState<WorkoutDay[]>(WEEKLY_WORKOUT_PLAN);
  const [isLoading, setIsLoading] = useState(true);
  const [hasWorkout, setHasWorkout] = useState(false);
  const [workoutData, setWorkoutData] = useState<WorkoutByDateResponse | null>(null);
  const { authToken } = useOnboarding();

  useEffect(() => {
    const checkAndLoadWorkout = async () => {
      try {
        setIsLoading(true);
        
        // Получаем сегодняшнюю дату
        const today = new Date();
        const dateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        
        // Проверяем наличие тренировки через API
        if (authToken) {
          const response = await apiService.getWorkoutByDate(authToken, dateString);
          
          if (response.success && response.data) {
            // Тренировка найдена
            setHasWorkout(true);
            setWorkoutData(response.data);
            
            // Конвертируем в формат WorkoutDay для отображения
            const workoutDay: WorkoutDay = {
              id: `workout-${dateString}`,
              day: getDayName(today.getDay()),
              label: response.data.workoutTitle,
              focus: response.data.focus,
              duration: calculateDuration(response.data.exercises),
              intensity: mapLevelToIntensity(response.data.level),
              calories: estimateCalories(response.data.exercises.length, response.data.level),
              exercises: response.data.exercises.map((ex) => ({
                id: `exercise-${ex.id}`,
                name: capitalizeFirst(ex.title),
                description: ex.description ? capitalizeFirst(ex.description) : '',
                sets: 3,
                reps: ex.duration.type === 'reps' ? String(ex.duration.value) : '10-12',
                rest: '60 сек',
                equipment: ex.equipment ? capitalizeFirst(ex.equipment) : '',
                tips: [],
                video: ex.video, // Сохраняем URL видео из API
                exerciseId: ex.id, // Сохраняем оригинальный числовой ID для API
              })),
              isRest: false,
            };
            
            setWorkouts([workoutDay]);
          } else {
            // Тренировки нет - используем сохраненные данные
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
                    name: capitalizeFirst(ex.name),
                    description: capitalizeFirst(ex.description || ''),
                    sets: ex.sets,
                    reps: ex.reps,
                    rest: ex.rest || '60 сек',
                    tempo: ex.tempo,
                    equipment: ex.equipment ? capitalizeFirst(ex.equipment) : '',
                    tips: ex.tips || [],
                  })),
                  isRest: workout.isRest,
                };
              });
              setWorkouts(convertedWorkouts);
            } else {
              // Нет сохраненных тренировок - проверяем, проходил ли пользователь опрос
              const surveyData = await AsyncStorage.getItem('workout_survey_data');
              if (!surveyData) {
                // Не проходил опрос - перенаправляем на опрос
                setTimeout(() => {
                  const parentNavigator = navigation.getParent();
                  if (parentNavigator) {
                    parentNavigator.navigate('WorkoutSurvey1');
                  } else {
                    navigation.navigate('WorkoutSurvey1');
                  }
                }, 500);
                return;
              }
              // Проходил опрос, но нет тренировок - используем моковые данные
              setWorkouts(WEEKLY_WORKOUT_PLAN);
            }
          }
        } else {
          // Нет токена - используем сохраненные данные или моковые
          const storedWorkouts = await AsyncStorage.getItem('generated_workouts');
          if (storedWorkouts) {
            const parsedWorkouts: GeneratedWorkout[] = JSON.parse(storedWorkouts);
            // ... конвертация как выше
            setWorkouts(WEEKLY_WORKOUT_PLAN);
          }
        }
      } catch (error) {
        console.error('Error checking workout:', error);
        // В случае ошибки используем моковые данные
        setWorkouts(WEEKLY_WORKOUT_PLAN);
      } finally {
        setIsLoading(false);
      }
    };

    checkAndLoadWorkout();
  }, [authToken, navigation]);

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
    // Примерная оценка: 5 минут на упражнение
    const minutes = exercises.length * 5;
    return `${minutes} мин`;
  };

  const estimateCalories = (exerciseCount: number, level: string): number => {
    // Примерная оценка калорий
    const baseCalories = exerciseCount * 50;
    const levelMultiplier = level.includes('beginner') ? 0.8 : level.includes('advanced') ? 1.2 : 1;
    return Math.round(baseCalories * levelMultiplier);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.header}>
            <SkeletonLoader width={40} height={40} borderRadius={20} />
            <View style={styles.headerTextContainer}>
              <SkeletonLoader width={200} height={32} borderRadius={8} style={{ marginBottom: 8 }} />
              <SkeletonLoader width={150} height={16} borderRadius={8} />
            </View>
            <SkeletonLoader width={40} height={40} borderRadius={20} />
          </View>

          <SkeletonLoader width="100%" height={16} borderRadius={8} style={{ marginBottom: 16, marginHorizontal: 24 }} />

          {/* Skeleton для summary card */}
          <View style={[styles.skeletonCard, { marginHorizontal: 24, marginBottom: 20 }]}>
            <SkeletonLoader width={120} height={12} borderRadius={6} style={{ marginBottom: 16 }} />
            <SkeletonLoader width="80%" height={24} borderRadius={8} style={{ marginBottom: 8 }} />
            <SkeletonLoader width="60%" height={16} borderRadius={8} style={{ marginBottom: 24 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <SkeletonLoader width={60} height={22} borderRadius={8} />
              <SkeletonLoader width={60} height={22} borderRadius={8} />
              <SkeletonLoader width={60} height={22} borderRadius={8} />
            </View>
          </View>

          {/* Skeleton для карточек тренировок */}
          {[1, 2, 3].map((i) => (
            <View key={i} style={[styles.skeletonCard, { marginHorizontal: 24, marginBottom: 16 }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                <SkeletonLoader width={80} height={14} borderRadius={6} />
                <SkeletonLoader width={70} height={24} borderRadius={12} />
              </View>
              <SkeletonLoader width="70%" height={22} borderRadius={8} style={{ marginBottom: 12 }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 }}>
                <SkeletonLoader width={80} height={16} borderRadius={6} />
                <SkeletonLoader width={60} height={16} borderRadius={6} />
                <SkeletonLoader width={50} height={16} borderRadius={6} />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <SkeletonLoader width={100} height={28} borderRadius={12} />
                <SkeletonLoader width={120} height={28} borderRadius={12} />
                <SkeletonLoader width={90} height={28} borderRadius={12} />
              </View>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const activeDays = workouts.filter((day) => !day.isRest);
  const restDays = workouts.length - activeDays.length;
  const totalWorkouts = activeDays.length;
  const totalMinutes = activeDays.reduce((acc, day) => acc + parseInt(day.duration, 10), 0);
  const totalCalories = activeDays.reduce((acc, day) => acc + day.calories, 0);
  const nextWorkout = activeDays[0];

  const handleSelectWorkout = (workout: WorkoutDay) => {
    if (workout.isRest) return;
    navigation.navigate('WorkoutDetail', { workoutId: workout.id });
  };

  const renderSummaryCard = () => (
    <LinearGradient
      colors={['#111827', '#1F2937']}
      style={styles.summaryCard}
    >
      <Text style={styles.summaryLabel}>неделя тренировок</Text>
      <Text style={styles.summaryTitle}>Готовы к {totalWorkouts} занятиям</Text>
      <Text style={styles.summarySubtitle}>
        ориентир: {totalMinutes} мин • ~{totalCalories} ккал • отдых {restDays} дней
      </Text>

      {nextWorkout && (
        <View style={styles.nextWorkoutBox}>
          <View style={styles.nextBadge}>
            <Text style={styles.nextBadgeText}>следующая</Text>
          </View>
          <View style={styles.nextInfo}>
            <Text style={styles.nextTitle}>{nextWorkout.label}</Text>
            <Text style={styles.nextMeta}>{nextWorkout.duration} • {nextWorkout.focus}</Text>
          </View>
          <TouchableOpacity
            style={styles.nextButton}
            onPress={() => handleSelectWorkout(nextWorkout)}
            activeOpacity={0.8}
          >
            <Text style={styles.nextButtonText}>Открыть</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.summaryStatsRow}>
        <View style={styles.summaryStat}>
          <Text style={styles.summaryStatValue}>{totalWorkouts}</Text>
          <Text style={styles.summaryStatLabel}>тренировок</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryStat}>
          <Text style={styles.summaryStatValue}>{totalMinutes}</Text>
          <Text style={styles.summaryStatLabel}>минут</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryStat}>
          <Text style={styles.summaryStatValue}>{totalCalories}</Text>
          <Text style={styles.summaryStatLabel}>ккал</Text>
        </View>
      </View>
    </LinearGradient>
  );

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
          <Text style={styles.title}>Твоя неделя</Text>
          <View style={styles.placeholder} />
        </View>

        <Text style={styles.subtitle}>
          Выберите тренировочный день, чтобы увидеть упражнения
        </Text>

        {renderSummaryCard()}

        {workouts.map((day) => (
          <TouchableOpacity
            key={day.id}
            style={[
              styles.dayCard,
              day.isRest && styles.dayCardRest,
            ]}
            activeOpacity={day.isRest ? 1 : 0.8}
            onPress={() => handleSelectWorkout(day)}
          >
            <View style={styles.dayHeader}>
              <Text style={styles.dayLabel}>{day.day}</Text>
              <Text style={[
                styles.intensityBadge,
                styles[`intensity_${day.intensity}` as const],
              ]}>
                {day.intensity}
              </Text>
            </View>

            <Text style={[
              styles.focusText,
              day.isRest && styles.focusTextRest,
            ]}>
              {day.label}
            </Text>

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Text style={styles.metaValue}>{day.duration}</Text>
                <Text style={styles.metaLabel}>длительность</Text>
              </View>
              <View style={styles.metaDivider} />
              <View style={styles.metaItem}>
                <Text style={styles.metaValue}>{day.calories}</Text>
                <Text style={styles.metaLabel}>ккал</Text>
              </View>
              <View style={styles.metaDivider} />
              <View style={styles.metaItem}>
                <Text style={styles.metaValue}>{day.exercises.length}</Text>
                <Text style={styles.metaLabel}>упр.</Text>
              </View>
            </View>

            <View style={styles.previewRow}>
              {day.exercises.slice(0, 3).map((exercise) => (
                <View key={exercise.id} style={styles.previewPill}>
                  <Text style={styles.previewText}>{exercise.name}</Text>
                </View>
              ))}
              {day.exercises.length > 3 && (
                <View style={styles.morePill}>
                  <Text style={styles.previewText}>
                    +{day.exercises.length - 3}
                  </Text>
                </View>
              )}
            </View>

            {!day.isRest && (
              <Text style={styles.chevron}>›</Text>
            )}
          </TouchableOpacity>
        ))}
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
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 26,
    color: COLORS.text,
    fontWeight: '300',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textLight,
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  summaryCard: {
    marginHorizontal: 24,
    marginBottom: 20,
    borderRadius: 24,
    padding: 24,
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    fontSize: 12,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  summaryTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  summarySubtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    marginBottom: 20,
  },
  nextWorkoutBox: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  nextBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 10,
  },
  nextBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    letterSpacing: 1,
  },
  nextInfo: {
    marginBottom: 10,
  },
  nextTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  nextMeta: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  nextButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  nextButtonText: {
    color: '#111827',
    fontWeight: '700',
  },
  summaryStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
  },
  summaryStatValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  summaryStatLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  placeholder: {
    width: 40,
  },
  dayCard: {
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
    position: 'relative',
  },
  dayCardRest: {
    opacity: 0.6,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dayLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textLight,
    textTransform: 'uppercase',
  },
  intensityBadge: {
    fontSize: 12,
    textTransform: 'uppercase',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    color: '#FFF',
    fontWeight: '600',
  },
  intensity_низкая: {
    backgroundColor: '#10B981',
  },
  intensity_средняя: {
    backgroundColor: '#F59E0B',
  },
  intensity_высокая: {
    backgroundColor: '#EF4444',
  },
  focusText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  focusTextRest: {
    color: COLORS.textLight,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  metaLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  metaDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E5E7EB',
  },
  previewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    paddingRight: 24,
  },
  previewPill: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  morePill: {
    backgroundColor: '#E8EDF3',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  previewText: {
    fontSize: 12,
    color: COLORS.text,
  },
  chevron: {
    position: 'absolute',
    right: 24,
    top: '50%',
    marginTop: -12,
    fontSize: 28,
    color: COLORS.textLight,
    fontWeight: '300',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textLight,
  },
  headerTextContainer: {
    flex: 1,
    paddingHorizontal: 12,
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

export default WorkoutPlanScreen;

