import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, Animated, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { apiService, MealType } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { getMealTypeByTime, isValidMealType } from '../utils/mealType';
import { useLanguage } from '../context/LanguageContext';

const AddManualMealScreen = ({ navigation, route }: any) => {
  const { authToken, userProfile } = useOnboarding();
  const { t, language } = useLanguage();
  const [description, setDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const routeMealType = route?.params?.mealType;
  const mealType: MealType = isValidMealType(routeMealType) ? routeMealType : getMealTypeByTime();
  
  // Используем локальную дату вместо UTC для корректной работы в разных часовых поясах
  const getLocalDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const selectedDate = route?.params?.date || getLocalDateString();
  
  // Определяем цвета кнопки по полу
  const gender = userProfile?.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  const buttonGradientColors = isMale 
    ? ['#F97316', '#EA580C'] as const // Оранжевый для мужчин
    : ['#EC4899', '#DB2777'] as const; // Розовый для женщин
  
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Анимация пульсации при анализе
  useEffect(() => {
    if (isAnalyzing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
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
    } else {
      pulseAnim.setValue(1);
    }
  }, [isAnalyzing]);

  // Примеры для быстрого выбора
  const quickExamples = t('addManualMeal.examples') as string[];

  const handleAnalyze = async () => {
    if (!description.trim()) {
      Alert.alert(t('foodAnalysis.error') as string, t('addManualMeal.errorDescription') as string);
      return;
    }

    if (!authToken) {
      Alert.alert(t('foodAnalysis.error') as string, t('addManualMeal.errorLogin') as string);
      return;
    }

    setIsAnalyzing(true);

    try {
      const result = await apiService.analyzeFoodText(authToken, description.trim(), language);
      
      setIsAnalyzing(false);

      if (result.success && result.data) {
        const foodData = (result.data as any)?.data || result.data;
        
        // Переходим на экран с результатами (без изображения)
        navigation.navigate('FoodAnalysis', {
          analysisData: foodData,
          imageUri: null, // Нет изображения для ручного ввода
          mealType: mealType,
          date: selectedDate,
        });
      } else {
        Alert.alert(
          t('foodAnalysis.error') as string,
          result.error || (t('addManualMeal.errorAnalyze') as string)
        );
      }
    } catch (error: any) {
      setIsAnalyzing(false);
      Alert.alert(t('foodAnalysis.error') as string, t('foodAnalysis.analysisError') as string);
      console.error('Text analysis error:', error);
    }
  };

  const handleQuickExample = (example: string) => {
    // Убираем эмодзи из примера
    const cleanText = example.replace(/[^\p{L}\p{N}\s-]/gu, '').trim();
    setDescription(cleanText);
    
    // Анимация нажатия
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.backButtonContainer}>
            <BackButton onPress={() => navigation.goBack()} />
          </View>
          
          <View style={styles.content}>
            {/* Заголовок */}
            <View style={styles.header}>
              <Text style={styles.title}>
                {isAnalyzing ? t('addManualMeal.analyzing') : t('addManualMeal.title')}
              </Text>
              <Text style={styles.subtitle}>
                {isAnalyzing 
                  ? t('addManualMeal.analyzingSubtitle') 
                  : t('addManualMeal.subtitle')}
              </Text>
            </View>

            {/* Поле ввода */}
            <View style={styles.inputContainer}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>{t('addManualMeal.inputLabel')}</Text>
                <Text style={styles.characterCount}>{description.length}/100</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder={t('addManualMeal.placeholder') as string}
                placeholderTextColor={COLORS.textLight}
                value={description}
                onChangeText={setDescription}
                maxLength={100}
                multiline
                numberOfLines={4}
                editable={!isAnalyzing}
                autoFocus={true}
              />
            </View>

            {/* Быстрые примеры */}
            <View style={styles.examplesSection}>
              <Text style={styles.examplesTitle}>{t('addManualMeal.examplesTitle')}</Text>
              <View style={styles.examplesGrid}>
                {quickExamples.map((example, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.exampleChip}
                    onPress={() => handleQuickExample(example)}
                    activeOpacity={0.7}
                    disabled={isAnalyzing}
                  >
                    <Text style={styles.exampleText}>{example}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Советы */}
            <View style={styles.tipsCard}>
              <Text style={styles.tipsTitle}>{t('addManualMeal.tipsTitle')}</Text>
              <Text style={styles.tip}>• {t('addManualMeal.tip1')}</Text>
              <Text style={styles.tip}>• {t('addManualMeal.tip2')}</Text>
              <Text style={styles.tip}>• {t('addManualMeal.tip3')}</Text>
            </View>

            {/* Кнопка анализа */}
            <TouchableOpacity
              style={[
                styles.analyzeButton, 
                isAnalyzing && styles.analyzeButtonDisabled,
                description.trim() && {
                  shadowColor: isMale ? '#F97316' : '#EC4899',
                }
              ]}
              onPress={handleAnalyze}
              disabled={isAnalyzing || !description.trim()}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isAnalyzing 
                  ? ['#9CA3AF', '#6B7280'] 
                  : description.trim() 
                  ? buttonGradientColors
                  : ['#E5E7EB', '#D1D5DB']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.analyzeGradient}
              >
                <Text style={[
                  styles.analyzeButtonText,
                  (!description.trim() && !isAnalyzing) && styles.analyzeButtonTextDisabled
                ]}>
                  {isAnalyzing ? t('addManualMeal.analyzing') : t('addManualMeal.analyze')}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  backButtonContainer: {
    paddingLeft: 8,
    paddingTop: 8,
  },
  content: {
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 0,
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  characterCount: {
    fontSize: 13,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    fontSize: 16,
    color: COLORS.text,
    minHeight: 120,
    textAlignVertical: 'top',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 2,
    borderColor: '#F0F0F0',
  },
  examplesSection: {
    marginBottom: 24,
  },
  examplesTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  examplesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  exampleChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  exampleText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
  },
  tipsCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  tipsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
  },
  tip: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 4,
  },
  analyzeButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
    marginTop: 8,
  },
  analyzeButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  analyzeGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzeButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  analyzeButtonTextDisabled: {
    color: '#9CA3AF',
  },
});

export default AddManualMealScreen;

