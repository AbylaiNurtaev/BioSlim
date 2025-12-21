
import React, { useRef, useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus, AVPlaybackStatusSuccess } from 'expo-av';
import { Lightbulb } from 'lucide-react-native';
import { COLORS } from '../constants/colors';
import { API_URL } from '../config/api';
import type { WorkoutExercise } from '../data/workoutPlan';
import { useOnboarding } from '../context/OnboardingContext';
import { capitalizeFirst, shouldShowEquipment } from '../utils/textFormatter';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { apiService } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface ExerciseVideoScreenProps {
  navigation: any;
  route: {
    params: {
      exercise: WorkoutExercise;
      workoutTitle: string;
      workoutDate?: string | null;
    };
  };
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const VIDEO_WIDTH = SCREEN_WIDTH * 0.9;

const ExerciseVideoScreen = ({ navigation, route }: ExerciseVideoScreenProps) => {
  const { exercise, workoutTitle, workoutDate } = route.params;
  const { authToken } = useOnboarding();
  const { t } = useLanguage();
  const videoRef = useRef<Video>(null);
  const [isBuffering, setIsBuffering] = useState(true);
  const [videoError, setVideoError] = useState<string | null>(null);
  // Закомментировано: функционал добавления и сохранения подходов
  // const [weightInput, setWeightInput] = useState('');
  // const [repsInput, setRepsInput] = useState('');
  // const [sets, setSets] = useState<{ id: string; weight: number; reps: number; completed: boolean }[]>([]);
  // const [maxWeight, setMaxWeight] = useState<number | null>(null);
  // const [lastWorkoutWeight, setLastWorkoutWeight] = useState<number | null>(null);
  // const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  // const [isSaving, setIsSaving] = useState(false);

  // Извлекаем exerciseId - сначала пробуем exerciseId, потом число, потом парсим из строки id
  const getExerciseId = (): number | null => {
    // Если есть прямое поле exerciseId, используем его
    if (exercise.exerciseId !== undefined && exercise.exerciseId !== null) {
      console.log('Using direct exerciseId:', exercise.exerciseId);
      return exercise.exerciseId;
    }
    
    // Если exercise.id уже число
    if (typeof exercise.id === 'number') {
      console.log('Exercise ID is already a number:', exercise.id);
      return exercise.id;
    }
    
    // Иначе пытаемся извлечь из строкового id
    if (!exercise.id) {
      console.log('Exercise ID is missing');
      return null;
    }
    
    console.log('Trying to extract exerciseId from:', exercise.id);
    
    const idStr = String(exercise.id);
    
    // Пробуем разные форматы: exercise-123, или просто число в строке
    let match = idStr.match(/exercise-(\d+)/);
    if (match) {
      const id = parseInt(match[1], 10);
      console.log('Extracted ID from exercise-XXX format:', id);
      return id;
    }
    
    // Пробуем просто число в строке
    match = idStr.match(/(\d+)/);
    if (match) {
      const id = parseInt(match[1], 10);
      console.log('Extracted ID from number format:', id);
      return id;
    }
    console.log('Could not extract exerciseId from:', exercise.id);
    return null;
  };

  const exerciseId = getExerciseId();
  const exerciseTitle = exercise.name;
  
  // Логируем для отладки
  useEffect(() => {
    console.log('ExerciseVideoScreen - exercise:', {
      id: exercise.id,
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      extractedExerciseId: exerciseId,
      workoutDate,
    });
  }, []);

  // Получаем URL видео из упражнения
  const getVideoUri = () => {
    // Проверяем наличие video в упражнении
    if (!exercise.video || exercise.video.trim() === '') {
      return null;
    }
    
    // Если уже полный URL, используем как есть
    if (exercise.video.startsWith('http')) {
      return exercise.video;
    }
    
    // Если относительный путь, добавляем API_URL
    return `${API_URL}${exercise.video}`;
  };
  
  const videoUri = getVideoUri();
  
  // Определяем формат видео для лучшей обработки
  const getVideoFormat = (uri: string | null): 'mp4' | 'mov' | 'unknown' => {
    if (!uri) return 'unknown';
    const lowerUri = uri.toLowerCase();
    if (lowerUri.includes('.mp4') || lowerUri.includes('mp4')) return 'mp4';
    if (lowerUri.includes('.mov') || lowerUri.includes('mov')) return 'mov';
    return 'unknown';
  };
  
  const videoFormat = getVideoFormat(videoUri);

  // Закомментировано: загрузка истории весов и сохраненных подходов
  // useEffect(() => {
  //   const loadHistory = async () => {
  //     if (!authToken || !exerciseTitle) {
  //       setIsLoadingHistory(false);
  //       return;
  //     }

  //     try {
  //       setIsLoadingHistory(true);

  //       // Загружаем максимальный вес
  //       const maxWeightResponse = await apiService.getExerciseMaxWeight(authToken, exerciseTitle);
  //       if (maxWeightResponse.success && maxWeightResponse.data && maxWeightResponse.data.maxWeight) {
  //         const weight = maxWeightResponse.data.maxWeight;
  //         setMaxWeight(weight > 0 ? weight : null);
  //       } else {
  //         setMaxWeight(null);
  //       }

  //       // Загружаем последнюю тренировку
  //       const lastWorkoutResponse = await apiService.getExerciseLastWorkout(authToken, exerciseTitle);
  //       if (lastWorkoutResponse.success && lastWorkoutResponse.data) {
  //         // Находим максимальный вес из последней тренировки
  //         const lastSets = lastWorkoutResponse.data.sets || [];
  //         if (lastSets.length > 0) {
  //           const maxWeightFromLast = Math.max(...lastSets.map((s: any) => s.weight || 0));
  //           setLastWorkoutWeight(maxWeightFromLast > 0 ? maxWeightFromLast : null);
  //         } else {
  //           setLastWorkoutWeight(null);
  //         }
  //       } else {
  //         setLastWorkoutWeight(null);
  //       }

  //       // Загружаем сохраненные подходы для этой конкретной даты, если дата указана
  //       if (workoutDate) {
  //         try {
  //           console.log('Loading saved sets for date:', workoutDate, 'exercise:', exerciseTitle);
  //           // Используем историю упражнения и ищем подходы для нужной даты
  //           const historyResponse = await apiService.getExerciseHistory(authToken, exerciseTitle, 50);
  //           console.log('History response:', historyResponse);
            
  //           if (historyResponse.success && historyResponse.data && historyResponse.data.history) {
  //             // Ищем подходы для текущей даты тренировки
  //             const todayEntry = historyResponse.data.history.find(
  //               (entry: any) => entry.date === workoutDate
  //             );
              
  //             console.log('Found entry for date:', workoutDate, todayEntry);
              
  //             if (todayEntry && todayEntry.sets && todayEntry.sets.length > 0) {
  //               // Конвертируем сохраненные подходы в формат для отображения
  //               const savedSets = todayEntry.sets.map((set: any, index: number) => ({
  //                 id: `saved-${set.setNumber || index + 1}-${set.weight}-${set.reps}`,
  //                 weight: set.weight,
  //                 reps: set.reps,
  //                 completed: set.completed !== false, // По умолчанию true
  //               }));
              
  //               console.log('Loaded saved sets:', savedSets);
  //               setSets(savedSets);
  //             } else {
  //               console.log('No saved sets found for date:', workoutDate);
  //             }
  //           } else {
  //             console.log('History response not successful or no data');
  //           }
  //         } catch (error) {
  //           console.error('Error loading saved sets:', error);
  //           // Не критично, просто не загрузим сохраненные подходы
  //         }
  //       }
  //     } catch (error) {
  //       console.error('Error loading exercise history:', error);
  //       setMaxWeight(null);
  //       setLastWorkoutWeight(null);
  //     } finally {
  //       setIsLoadingHistory(false);
  //     }
  //   };

  //   loadHistory();
  // }, [authToken, exerciseTitle, workoutDate]);

  // Закомментировано: функции для работы с подходами
  // const handleAddSet = () => {
  //   const weight = parseFloat(weightInput.trim());
  //   const reps = parseInt(repsInput.trim(), 10);

  //   if (!weightInput.trim() || !repsInput.trim() || isNaN(weight) || isNaN(reps) || weight <= 0 || reps <= 0) {
  //     Alert.alert('Ошибка', 'Введите корректные значения веса и повторений');
  //     return;
  //   }

  //   setSets((prev) => [
  //     ...prev,
  //     {
  //       id: Date.now().toString(),
  //       weight,
  //       reps,
  //       completed: true,
  //     },
  //   ]);

  //   setWeightInput('');
  //   setRepsInput('');
  // };

  // const handleRemoveSet = (setId: string) => {
  //   setSets((prev) => prev.filter((s) => s.id !== setId));
  // };

  // const handleSaveWorkout = async () => {
  //   if (!authToken) {
  //     Alert.alert('Ошибка', 'Необходима авторизация');
  //     return;
  //   }

  //   if (!workoutDate) {
  //     Alert.alert('Ошибка', 'Не указана дата тренировки');
  //     return;
  //   }

  //   if (!exerciseId) {
  //     Alert.alert('Ошибка', 'Не удалось определить ID упражнения. Сохранение невозможно.');
  //     return;
  //   }

  //   if (sets.length === 0) {
  //     Alert.alert('Ошибка', 'Добавьте хотя бы один подход');
  //     return;
  //   }

  //   try {
  //     setIsSaving(true);

  //     const workoutData = {
  //       completed: true,
  //       exercises: [
  //         {
  //           exerciseId,
  //           exerciseTitle,
  //           sets: sets.map((set, index) => ({
  //             setNumber: index + 1,
  //             reps: set.reps,
  //             weight: set.weight,
  //             completed: set.completed,
  //           })),
  //         },
  //       ],
  //     };

  //     console.log('Saving workout data:', {
  //       date: workoutDate,
  //       exerciseId,
  //       exerciseTitle,
  //       setsCount: sets.length,
  //       data: workoutData,
  //     });

  //     const response = await apiService.completeWorkout(authToken, workoutDate, workoutData);

  //     console.log('Save workout response:', response);

  //     if (response.success) {
  //       Alert.alert('Успешно', 'Результаты тренировки сохранены', [
  //         {
  //           text: 'OK',
  //           onPress: () => {
  //             // Обновляем сохраненные подходы после успешного сохранения
  //             setSets(workoutData.exercises[0].sets.map((set, index) => ({
  //               id: `saved-${set.setNumber}-${set.weight}-${set.reps}`,
  //               weight: set.weight,
  //               reps: set.reps,
  //               completed: set.completed,
  //             })));
  //           },
  //         },
  //       ]);
  //     } else {
  //       console.error('Save workout failed:', response.error);
  //       Alert.alert('Ошибка', response.error || 'Не удалось сохранить результаты');
  //     }
  //   } catch (error: any) {
  //     console.error('Error saving workout:', error);
  //     Alert.alert('Ошибка', error.message || 'Не удалось сохранить результаты тренировки');
  //   } finally {
  //     setIsSaving(false);
  //   }
  // };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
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
          <Text style={styles.workoutLabel}>{workoutTitle}</Text>
          <Text style={styles.title}>{capitalizeFirst(exercise.name)}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.videoContainer}>
        {isBuffering && (
          <View style={styles.videoLoader}>
            <SkeletonLoader width={VIDEO_WIDTH} height={400} borderRadius={20} />
            <View style={styles.videoLoaderContent}>
            <ActivityIndicator color="#FFFFFF" size="large" />
            <Text style={styles.videoLoaderText}>Загружаем видео...</Text>
            </View>
          </View>
        )}
        {videoUri ? (
          <Video
            ref={videoRef}
            style={styles.video}
            source={{ uri: encodeURI(videoUri) }}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={false}
            isMuted={true}
            onLoadStart={() => {
              setVideoError(null);
              setIsBuffering(true);
            }}
            onLoad={() => {
              // После загрузки видео на Android начинаем воспроизведение
              if (Platform.OS === 'android') {
                // Для MOV формата на Android может потребоваться больше времени
                const delay = videoFormat === 'mov' ? 500 : 200;
                setTimeout(() => {
                  videoRef.current?.playAsync().catch((error) => {
                    console.error('Error starting playback on Android:', error);
                    const errorMessage = String(error);
                    if (errorMessage.includes('Decoder') || errorMessage.includes('goldfish')) {
                      setVideoError('Видео не может воспроизводиться на эмуляторе Android. Используйте реальное устройство.');
                    } else {
                      setVideoError('Не удаётся воспроизвести видео на Android.');
                    }
                    setIsBuffering(false);
                  });
                }, delay);
              } else if (Platform.OS === 'ios') {
                // На iOS начинаем воспроизведение автоматически
                setTimeout(() => {
                  videoRef.current?.playAsync().catch((error) => {
                    console.error('Error starting playback on iOS:', error);
                  });
                }, 100);
              }
            }}
            onReadyForDisplay={() => {
              setIsBuffering(false);
              // На Android начинаем воспроизведение после готовности
              if (Platform.OS === 'android') {
                setTimeout(() => {
                  videoRef.current?.playAsync().catch((error) => {
                    console.error('Error starting playback on Android after ready:', error);
                  });
                }, 100);
              }
            }}
            onPlaybackStatusUpdate={(status: AVPlaybackStatus) => {
              if (!status.isLoaded) {
                setIsBuffering(true);
                if ('error' in status && status.error) {
                  const errorMessage = String(status.error);
                  console.error('Video playback status error:', errorMessage);
                  
                  // На Android пробуем обработать ошибку декодера
                  if (Platform.OS === 'android' && (errorMessage.includes('Decoder') || errorMessage.includes('goldfish'))) {
                    // Это известная проблема с эмулятором Android - аппаратный декодер не поддерживается
                    setVideoError('Видео не может воспроизводиться на эмуляторе Android. Пожалуйста, используйте реальное устройство для просмотра видео.');
                    setIsBuffering(false);
                  } else if (Platform.OS === 'android' && videoFormat === 'mov') {
                    // MOV формат может иметь проблемы на некоторых Android устройствах
                    setVideoError('Формат MOV может не поддерживаться на этом устройстве Android. Попробуйте использовать MP4 формат.');
                  setIsBuffering(false);
                  } else {
                    setVideoError(`Ошибка воспроизведения: ${errorMessage}`);
                    setIsBuffering(false);
                  }
                } else {
                  setVideoError(null);
                }
                return;
              }
              
              const successStatus = status as AVPlaybackStatusSuccess;
              setIsBuffering(successStatus.isBuffering ?? false);

              if (successStatus.didJustFinish) {
                videoRef.current?.setStatusAsync({ shouldPlay: false }).catch(() => {});
              }
            }}
            onError={(error: string) => {
              const errorMessage = String(error);
              console.error('Video playback error:', errorMessage);
              setIsBuffering(false);
              
              // Более информативное сообщение для Android
              if (Platform.OS === 'android' && (errorMessage.includes('Decoder') || errorMessage.includes('goldfish'))) {
                // Это известная проблема с эмулятором Android - аппаратный декодер не поддерживается
                setVideoError('Видео не может воспроизводиться на эмуляторе Android из-за ограничений аппаратного декодера. Пожалуйста, используйте реальное устройство для просмотра видео.');
              } else if (Platform.OS === 'android' && videoFormat === 'mov') {
                // MOV формат может иметь проблемы на некоторых Android устройствах
                setVideoError('Формат MOV может не поддерживаться на этом устройстве Android. Попробуйте использовать MP4 формат или проверьте подключение к интернету.');
              } else {
                setVideoError('Не удаётся воспроизвести видео. Проверьте формат файла или подключение к интернету.');
              }
            }}
          />
        ) : (
          <View style={styles.videoLoader}>
            <Text style={styles.videoLoaderText}>Видео не доступно</Text>
          </View>
        )}
        {videoError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{videoError}</Text>
          </View>
        )}
      </View>

      {/* Заметка об инвентаре */}
      {shouldShowEquipment(exercise.equipment) && exercise.equipment && (
        <View style={styles.tipCard}>
          <View style={styles.tipIconContainer}>
            <Lightbulb size={20} color="#F59E0B" strokeWidth={2.5} />
          </View>
          <Text style={styles.tipCardText}>
            {t('workouts.exercise.equipmentVideoTip') as string}
          </Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('workouts.exercise.howToPerform') as string}</Text>
        <Text style={styles.description}>{capitalizeFirst(exercise.description)}</Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t('workouts.exercise.sets') as string}</Text>
            <Text style={styles.metaValue}>{exercise.sets}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t('workouts.exercise.reps') as string}</Text>
            <Text style={styles.metaValue}>{exercise.reps}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t('workouts.exercise.rest') as string}</Text>
            <Text style={styles.metaValue}>{exercise.rest}</Text>
          </View>
        </View>

        {exercise.tips && (
          <View style={styles.tipsBox}>
            {exercise.tips.map((tip, index) => (
              <View key={index} style={styles.tipRow}> 
                <Text style={styles.tipDot}>•</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Закомментировано: Карточка добавления подходов */}
      {/* <View style={styles.card}>
        <Text style={styles.sectionTitle}>Добавить подход</Text>
        <Text style={styles.description}>Фиксируйте вес и повторения для отслеживания прогресса</Text>

        <View style={styles.inputsRow}>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Вес (кг)</Text>
            <TextInput
              value={weightInput}
              onChangeText={setWeightInput}
              placeholder="Напр. 40"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Повторы</Text>
            <TextInput
              value={repsInput}
              onChangeText={setRepsInput}
              placeholder="Напр. 12"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.addSetButton,
            (!weightInput.trim() || !repsInput.trim()) && styles.addSetButtonDisabled,
          ]}
          onPress={handleAddSet}
          disabled={!weightInput.trim() || !repsInput.trim()}
        >
          <Text style={styles.addSetButtonText}>Добавить подход</Text>
        </TouchableOpacity>

        {sets.length > 0 && (
          <View style={styles.setsList}>
            {sets.map((item, index) => (
              <View key={item.id} style={styles.setItem}>
                <View style={styles.setBadge}>
                  <Text style={styles.setBadgeText}>{index + 1}</Text>
                </View>
                <Text style={styles.setText}>
                  {item.weight} кг • {item.reps} повторений
                </Text>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleRemoveSet(item.id)}
                >
                  <Text style={styles.removeButtonText}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {sets.length > 0 && workoutDate && (
          <TouchableOpacity
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSaveWorkout}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Сохранить результаты</Text>
            )}
          </TouchableOpacity>
        )}
      </View> */}
      </ScrollView>
    </SafeAreaView>
  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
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
  headerText: {
    flex: 1,
    paddingHorizontal: 12,
  },
  workoutLabel: {
    fontSize: 14,
    color: COLORS.textLight,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
  },
  placeholder: {
    width: 40,
  },
  videoContainer: {
    width: VIDEO_WIDTH,
    height: 400,
    backgroundColor: '#0F172A',
    marginTop: 24,
    marginBottom: 24,
    position: 'relative',
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoLoader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    zIndex: 10,
  },
  videoLoaderContent: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorBanner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(239,68,68,0.9)',
    padding: 10,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 13,
    textAlign: 'center',
  },
  videoLoaderText: {
    color: '#FFFFFF',
    marginTop: 8,
    fontSize: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: COLORS.textLight,
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  extraText: {
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 6,
  },
  tipsBox: {
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
  },
  tipRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  tipDot: {
    fontSize: 16,
    color: COLORS.text,
    marginRight: 8,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  inputWrapper: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    color: COLORS.text,
    fontSize: 15,
  },
  addSetButton: {
    marginTop: 18,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  addSetButtonDisabled: {
    backgroundColor: '#CBD5F5',
    shadowOpacity: 0.05,
  },
  addSetButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  setsList: {
    marginTop: 20,
    gap: 12,
  },
  setItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  setBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  setBadgeText: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  setText: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '600',
    flex: 1,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  removeButtonText: {
    fontSize: 20,
    color: '#DC2626',
    fontWeight: '700',
    lineHeight: 20,
  },
  historyContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F1F1',
    flexDirection: 'row',
    gap: 16,
  },
  historyItem: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  historyLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  historyValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  saveButton: {
    marginTop: 20,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  saveButtonDisabled: {
    backgroundColor: '#CBD5F5',
    shadowOpacity: 0.05,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FEF3C7',
    alignItems: 'flex-start',
  },
  tipIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  tipCardText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#92400E',
    fontWeight: '500',
  },
});

export default ExerciseVideoScreen;

