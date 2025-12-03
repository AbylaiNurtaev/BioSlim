import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Animated, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService } from '../services/api';
import { createWorkoutRequest } from '../utils/workoutMapper';

interface WorkoutSurvey6ScreenProps {
  navigation: any;
  route?: any;
}

type WorkoutFrequency = '1' | '2' | '3' | '4' | '5' | '6' | '7';

const WorkoutSurvey6Screen = ({ navigation, route }: WorkoutSurvey6ScreenProps) => {
  const { authToken, userProfile } = useOnboarding();
  const [selectedFrequency, setSelectedFrequency] = useState<WorkoutFrequency | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState('Начинаем генерацию...');
  
  // Анимации для загрузки
  const loadingAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const frequencyOptions = [
    { value: '1' as WorkoutFrequency, label: '1 раз в неделю', emoji: '💪' },
    { value: '2' as WorkoutFrequency, label: '2 раза в неделю', emoji: '🏃' },
    { value: '3' as WorkoutFrequency, label: '3 раза в неделю', emoji: '🔥' },
    { value: '4' as WorkoutFrequency, label: '4 раза в неделю', emoji: '⚡' },
    { value: '5' as WorkoutFrequency, label: '5 раз в неделю', emoji: '💥' },
    { value: '6' as WorkoutFrequency, label: '6 раз в неделю', emoji: '🚀' },
    { value: '7' as WorkoutFrequency, label: '7 раз в неделю', emoji: '🏋️' },
  ];

  // Анимация загрузки
  useEffect(() => {
    if (isGenerating) {
      // Вращение
      Animated.loop(
        Animated.timing(loadingAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();

      // Пульсация
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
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
    }
  }, [isGenerating]);

  const handleContinue = async () => {
    if (!selectedFrequency) return;

    // Сохраняем данные опроса (включая частоту тренировок)
    const surveyData = {
      healthPermission: route?.params?.healthPermission ?? false,
      workoutLocation: route?.params?.workoutLocation ?? null,
      experienceLevel: route?.params?.fitnessLevel ?? route?.params?.experienceLevel ?? 3,
      muscleGroups: route?.params?.muscleGroups ?? [],
      equipment: route?.params?.equipment ?? [],
      workoutFrequency: parseInt(selectedFrequency, 10),
      completedAt: new Date().toISOString(),
    };

    try {
      await AsyncStorage.setItem('workout_survey_data', JSON.stringify(surveyData));
      // После выбора частоты и сохранения данных опроса
      // всегда переходим на экран с новой красивой анимацией генерации
      navigation.navigate('WorkoutSurveyComplete', {
        ...route?.params,
        workoutFrequency: parseInt(selectedFrequency, 10),
      });
    } catch (error: any) {
      console.error('Error generating workout:', error);
      setIsGenerating(false);
      Alert.alert('Ошибка', error.message || 'Произошла ошибка при сохранении данных опроса');
    }
  };

  const renderLoadingAnimation = () => {
    if (!isGenerating) return null;

    const rotate = loadingAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });

    const scale = pulseAnim;

    return (
      <Modal visible={isGenerating} transparent animationType="fade">
        <BlurView intensity={20} tint="dark" style={styles.loadingBlurContainer}>
          <Animated.View
            style={[
              styles.loadingCircle,
              {
                transform: [{ rotate }, { scale }],
              },
            ]}
          >
            <LinearGradient
              colors={['#F97316', '#EA580C', '#111827']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.loadingGradient}
            >
              <Text style={styles.loadingEmoji}>💪</Text>
            </LinearGradient>
          </Animated.View>
          <Text style={styles.loadingText}>Генерируем тренировку...</Text>
          <Text style={styles.loadingSubtext}>{generationProgress}</Text>
        </BlurView>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Сколько раз в неделю вы хотите тренироваться?</Text>
          <Text style={styles.subtitle}>
            Выберите количество тренировок для вашей программы
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {frequencyOptions.map((option) => {
            const isSelected = selectedFrequency === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.optionCard,
                  isSelected && styles.optionCardSelected,
                ]}
                onPress={() => setSelectedFrequency(option.value)}
                activeOpacity={0.7}
              >
                <View style={styles.optionContent}>
                  <Text style={styles.optionEmoji}>{option.emoji}</Text>
                  <Text style={[
                    styles.optionLabel,
                    isSelected && styles.optionLabelSelected,
                  ]}>
                    {option.label}
                  </Text>
                </View>
                {isSelected && (
                  <View style={styles.checkIcon}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {selectedFrequency && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleContinue}
            activeOpacity={0.8}
            disabled={isGenerating}
          >
            <LinearGradient
              colors={['#1F2937', '#2C3640']}
              style={styles.continueButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.continueButtonText}>Сгенерировать программу</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {renderLoadingAnimation()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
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
    fontSize: 28,
    color: COLORS.text,
    fontWeight: '300',
    lineHeight: 28,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 120,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 32,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#000000',
    textAlign: 'left',
    letterSpacing: -1,
    lineHeight: 42,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    lineHeight: 22,
  },
  optionsContainer: {
    gap: 16,
  },
  optionCard: {
    width: '100%',
    height: 80,
    borderRadius: 20,
    backgroundColor: '#E8EDF3',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardSelected: {
    backgroundColor: '#E8EDF3',
    borderColor: '#EB6C3E',
  },
  optionContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionEmoji: {
    fontSize: 32,
    marginRight: 16,
  },
  optionLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  optionLabelSelected: {
    color: '#1F2937',
  },
  checkIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EB6C3E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    backgroundColor: COLORS.background,
    zIndex: 10,
  },
  continueButton: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#414D54',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  continueButtonGradient: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  loadingBlurContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  loadingCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    marginBottom: 24,
  },
  loadingGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingEmoji: {
    fontSize: 56,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  loadingSubtext: {
    fontSize: 14,
    color: COLORS.textLight,
  },
});

export default WorkoutSurvey6Screen;

