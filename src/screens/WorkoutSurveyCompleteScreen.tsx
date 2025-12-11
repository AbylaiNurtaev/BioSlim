import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Modal, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService } from '../services/api';
import { createWorkoutRequest } from '../utils/workoutMapper';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface WorkoutSurveyCompleteScreenProps {
  navigation: any;
  route?: any;
}

const WorkoutSurveyCompleteScreen = ({ navigation, route }: WorkoutSurveyCompleteScreenProps) => {
  const scaleAnim = new Animated.Value(0);
  const opacityAnim = new Animated.Value(0);
  
  // Анимации для модального попапа
  const modalScaleAnim = useRef(new Animated.Value(0)).current;
  const modalOpacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const progressWidthAnim = useRef(new Animated.Value(0)).current;
  
  const [showGenerationModal, setShowGenerationModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState('');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const { authToken, userProfile } = useOnboarding();
  const { t } = useLanguage();

  useEffect(() => {
    // Сохраняем данные опроса при загрузке
    const saveSurveyData = async () => {
      const surveyData = {
        healthPermission: route?.params?.healthPermission ?? false,
        workoutLocation: route?.params?.workoutLocation ?? null,
        experienceLevel: route?.params?.fitnessLevel ?? route?.params?.experienceLevel ?? 3,
        muscleGroups: route?.params?.muscleGroups ?? [],
        equipment: route?.params?.equipment ?? [],
        completedAt: new Date().toISOString(),
      };

      try {
        await AsyncStorage.setItem('workout_survey_data', JSON.stringify(surveyData));
        console.log('Workout survey data saved:', surveyData);
      } catch (error) {
        console.error('Error saving survey data:', error);
      }
    };

    saveSurveyData();

    // Анимация появления основного контента
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Анимации для модального попапа
  useEffect(() => {
    if (showGenerationModal) {
      // Анимация появления модального окна
      Animated.parallel([
        Animated.spring(modalScaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Анимация пульсации
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Анимация вращения
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      modalScaleAnim.setValue(0);
      modalOpacityAnim.setValue(0);
      pulseAnim.setValue(1);
      rotateAnim.setValue(0);
    }
  }, [showGenerationModal]);

  // Таймер обратного отсчета
  useEffect(() => {
    if (isGenerating && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [isGenerating, timeRemaining]);

  // Экран больше не нужен как отдельный "подтверждающий" шаг,
  // оставляем его на случай навигации из старых мест, но сразу запускаем генерацию
  useEffect(() => {
    // При любом заходе на экран сразу запускаем генерацию,
    // чтобы не требовать от пользователя ещё одно нажатие
    handleGenerateWorkout();
  }, []);

  const handleGenerateWorkout = async () => {
    setShowGenerationModal(true);
    setIsGenerating(true);
    setGenerationError(null);
    setTimeRemaining(30);
        setGenerationProgress(t('workoutSurvey.complete.progressStart', 'Начинаем генерацию...'));

    const surveyData = {
      healthPermission: route?.params?.healthPermission ?? false,
      workoutLocation: route?.params?.workoutLocation ?? null,
      experienceLevel: route?.params?.fitnessLevel ?? route?.params?.experienceLevel ?? 3,
      muscleGroups: route?.params?.muscleGroups ?? [],
      equipment: route?.params?.equipment ?? [],
      workoutFrequency: route?.params?.workoutFrequency ?? 3,
      completedAt: new Date().toISOString(),
    };

    try {
      // Анимация прогресс-бара (30 секунд)
      Animated.timing(progressWidthAnim, {
        toValue: 1,
        duration: 30000,
        useNativeDriver: false,
      }).start();

      // Сообщения о прогрессе
      const progressMessages = [
        t('workoutSurvey.complete.progressAnalyze', 'Анализируем ваши данные...'),
        t('workoutSurvey.complete.progressSelect', 'Подбираем упражнения...'),
        t('workoutSurvey.complete.progressForm', 'Формируем программу...'),
        t('workoutSurvey.complete.progressOptimize', 'Оптимизируем нагрузку...'),
        t('workoutSurvey.complete.progressAlmost', 'Почти готово...'),
      ];

      let messageIndex = 0;
      const progressInterval = setInterval(() => {
        if (messageIndex < progressMessages.length) {
          setGenerationProgress(progressMessages[messageIndex]);
          messageIndex++;
        }
      }, 5000);

      if (authToken && userProfile) {
        const workoutRequest = createWorkoutRequest(surveyData, userProfile);
        console.log('Generating workout with request:', workoutRequest);

        const response = await apiService.generateWorkout(authToken, workoutRequest);

        clearInterval(progressInterval);
        progressWidthAnim.stopAnimation();

        if (response.success && response.data && response.data.workouts && response.data.workouts.length > 0) {
          setGenerationProgress(t('workoutSurvey.complete.progressDone', 'Готово!'));
          
          // Очищаем кэш старого плана недели, чтобы при следующем заходе подгрузился новый с бэка
          try {
            await AsyncStorage.removeItem('workout_week_data');
            await AsyncStorage.removeItem('workout_week_timestamp');
            // Также очищаем локальный список завершённых тренировок, т.к. программа полностью изменилась
            await AsyncStorage.removeItem('completed_workouts');
          } catch (cacheError) {
            console.error('Failed to clear cached workout week after regeneration:', cacheError);
          }
          
          // Сохраняем последний сгенерированный план (используется как резервный источник оффлайн)
          await AsyncStorage.setItem('generated_workouts', JSON.stringify(response.data.workouts));
          console.log('Generated workouts saved:', response.data.workouts);
          
          // Удаляем флаг "нет программы", так как тренировка сгенерирована
          await AsyncStorage.removeItem('workout_no_program');

          // Переход в раздел тренировок через 1.5 секунды
          setTimeout(() => {
            setIsGenerating(false);
            setShowGenerationModal(false);
            const parentNavigator = navigation.getParent();
            if (parentNavigator) {
              parentNavigator.navigate('Main', { screen: 'Workouts' });
            } else {
              navigation.navigate('Main', { screen: 'Workouts' });
            }
          }, 1500);
        } else {
          console.error('Failed to generate workout:', response.error);
          const errorMessage = response.error || t('workoutSurvey.complete.errorGenerate', 'Не удалось сгенерировать тренировку');
          setGenerationError(errorMessage);
          setGenerationProgress('Ошибка');
          setIsGenerating(false);
          
          // Сохраняем флаг, что у пользователя нет программы
          await AsyncStorage.setItem('workout_no_program', 'true');
          
          setTimeout(() => {
            setShowGenerationModal(false);
            // Возвращаемся назад, а не на страницу тренировок
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              // Если нельзя вернуться назад, идем на главный экран
              const parentNavigator = navigation.getParent();
              if (parentNavigator) {
                parentNavigator.navigate('Main', { screen: 'Workouts' });
              } else {
                navigation.navigate('Main', { screen: 'Workouts' });
              }
            }
          }, 3000);
        }
      } else {
        clearInterval(progressInterval);
        setGenerationError('Необходима авторизация');
        setIsGenerating(false);
        
        // Сохраняем флаг, что у пользователя нет программы
        await AsyncStorage.setItem('workout_no_program', 'true');
        
        setTimeout(() => {
          setShowGenerationModal(false);
          if (navigation.canGoBack()) {
            navigation.goBack();
          }
        }, 3000);
      }
    } catch (error) {
      console.error('Error generating workout:', error);
      setGenerationError('Произошла ошибка при генерации тренировки');
      setIsGenerating(false);
      progressWidthAnim.stopAnimation();
      
      // Сохраняем флаг, что у пользователя нет программы
      await AsyncStorage.setItem('workout_no_program', 'true');
      
      setTimeout(() => {
        setShowGenerationModal(false);
        if (navigation.canGoBack()) {
          navigation.goBack();
        }
      }, 3000);
    }
  };

  const handleGoToProfile = () => {
    const parentNavigator = navigation.getParent();
    if (parentNavigator) {
      parentNavigator.navigate('Main', { screen: 'Profile' });
    } else {
      navigation.navigate('Main', { screen: 'Profile' });
    }
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <LinearGradient
        colors={['#414D54', '#2d3640']}
        style={styles.gradient}
      >
        <Animated.View
          style={[
            styles.content,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          {/* Анимация генерации тренировки */}
          {isGenerating && (
            <View style={styles.generationContainer}>
              <Animated.View
                style={[
                  styles.loadingCircle,
                  {
                    transform: [
                      { scale: pulseAnim },
                      { rotate: spin },
                    ],
                  },
                ]}
              >
                <View style={styles.loadingCircleInner}>
                  <Text style={styles.loadingEmoji}>💪</Text>
                </View>
              </Animated.View>
              <Text style={styles.generationText}>
                {generationProgress || 'Генерация тренировки...'}
              </Text>
              <View style={styles.progressBar}>
                <Animated.View
                  style={[
                    styles.progressBarFill,
                    {
                      transform: [
                        {
                          scaleX: progressAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 1],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              </View>
              {generationError && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>⚠️ {generationError}</Text>
                  <Text style={styles.errorSubtext}>
                    Вы можете перейти в кабинет и попробовать позже
                  </Text>
                </View>
              )}
            </View>
          )}

          {!isGenerating && (
            <>
              <Text style={styles.emoji}>🎉</Text>
              <Text style={styles.title}>Отлично!</Text>
              <Text style={styles.subtitle}>
                Мы собрали всю необходимую информацию для создания вашей персональной программы тренировок
              </Text>
            </>
          )}

          {!isGenerating && (
            <View style={styles.summaryContainer}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Место тренировок</Text>
                <Text style={styles.summaryValue}>
                  {route?.params?.workoutLocation === 'home' && '🏠 Дома'}
                  {route?.params?.workoutLocation === 'gym' && '🏋️ В зале'}
                  {route?.params?.workoutLocation === 'outdoor' && '🌳 На улице'}
                </Text>
              </View>

              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Уровень опыта</Text>
                <Text style={styles.summaryValue}>
                  {route?.params?.experienceLevel === 'beginner' && '🌱 Новичок'}
                  {route?.params?.experienceLevel === 'intermediate' && '💪 Средний'}
                  {route?.params?.experienceLevel === 'advanced' && '🔥 Опытный'}
                </Text>
              </View>

              {route?.params?.muscleGroups && route.params.muscleGroups.length > 0 && (
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Группы мышц</Text>
                  <Text style={styles.summaryValue}>
                    {route.params.muscleGroups.length} выбрано
                  </Text>
                </View>
              )}

              {route?.params?.equipment && route.params.equipment.length > 0 && (
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Инвентарь</Text>
                  <Text style={styles.summaryValue}>
                    {route.params.equipment.length} позиций
                  </Text>
                </View>
              )}
            </View>
          )}

          <TouchableOpacity
            style={styles.finishButton}
            onPress={handleGenerateWorkout}
            activeOpacity={0.8}
          >
            <View style={styles.finishButtonInner}>
              <Text style={styles.finishButtonText}>Сгенерировать тренировку</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.profileButton}
            onPress={handleGoToProfile}
            activeOpacity={0.8}
          >
            <Text style={styles.profileButtonText}>Перейти в кабинет</Text>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>

      {/* Модальное окно генерации тренировки */}
      <Modal
        visible={showGenerationModal}
        transparent={true}
        animationType="none"
        onRequestClose={() => {
          if (!isGenerating) {
            setShowGenerationModal(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [{ scale: modalScaleAnim }],
                opacity: modalOpacityAnim,
              },
            ]}
          >
            <LinearGradient
              colors={['#414D54', '#2d3640']}
              style={styles.modalGradient}
            >
              {/* Анимированный круг с эмодзи */}
              <Animated.View
                style={[
                  styles.modalLoadingCircle,
                  {
                    transform: [
                      { scale: pulseAnim },
                      { rotate: spin },
                    ],
                  },
                ]}
              >
                <View style={styles.modalLoadingCircleInner}>
                  <Text style={styles.modalLoadingEmoji}>💪</Text>
                </View>
              </Animated.View>

              {/* Заголовок */}
              <Text style={styles.modalTitle}>Генерация тренировки</Text>
              <Text style={styles.modalSubtitle}>
                Процесс занимает около 30 секунд
              </Text>

              {/* Прогресс текст */}
              <Text style={styles.modalProgressText}>
                {generationProgress}
              </Text>

              {/* Таймер */}
              {isGenerating && (
                <Text style={styles.modalTimer}>
                  Осталось: {timeRemaining} сек
                </Text>
              )}

              {/* Прогресс-бар */}
              <View style={styles.modalProgressBar}>
                <Animated.View
                  style={[
                    styles.modalProgressBarFill,
                    {
                      width: progressWidthAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              </View>

              {/* Ошибка */}
              {generationError && (
                <View style={styles.modalErrorContainer}>
                  <Text style={styles.modalErrorText}>⚠️ {generationError}</Text>
                </View>
              )}

              {/* Кнопка закрытия (только если не генерируется) */}
              {!isGenerating && !generationError && (
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setShowGenerationModal(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalCloseButtonText}>Закрыть</Text>
                </TouchableOpacity>
              )}
            </LinearGradient>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  emoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
    letterSpacing: -1,
    lineHeight: 42,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
    paddingHorizontal: 8,
  },
  summaryContainer: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 40,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  summaryLabel: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  finishButton: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  finishButtonInner: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  generationContainer: {
    alignItems: 'center',
    marginBottom: 40,
    width: '100%',
  },
  loadingCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  loadingCircleInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingEmoji: {
    fontSize: 48,
  },
  generationText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  progressBar: {
    width: '80%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    transformOrigin: 'left',
  },
  errorContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    width: '100%',
  },
  errorText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorSubtext: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  profileButton: {
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  profileButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  // Стили для модального окна
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: SCREEN_WIDTH - 40,
    maxWidth: 400,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  modalGradient: {
    padding: 32,
    alignItems: 'center',
  },
  modalLoadingCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  modalLoadingCircleInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalLoadingEmoji: {
    fontSize: 56,
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  modalSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalProgressText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
    minHeight: 24,
  },
  modalTimer: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalProgressBar: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 20,
  },
  modalProgressBarFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
  },
  modalErrorContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    width: '100%',
  },
  modalErrorText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  modalCloseButton: {
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  modalCloseButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});

export default WorkoutSurveyCompleteScreen;

