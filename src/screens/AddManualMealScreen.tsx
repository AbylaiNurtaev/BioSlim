import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, Animated, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { apiService, MealType } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { getMealTypeByTime, isValidMealType } from '../utils/mealType';

const AddManualMealScreen = ({ navigation, route }: any) => {
  const { authToken } = useOnboarding();
  const [description, setDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const routeMealType = route?.params?.mealType;
  const mealType: MealType = isValidMealType(routeMealType) ? routeMealType : getMealTypeByTime();
  const selectedDate = route?.params?.date || new Date().toISOString().split('T')[0];
  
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
  const quickExamples = [
    '🍳 Яичница из 3-х яиц',
    '🥗 Греческий салат',
    '🍗 Куриная грудка 200г',
    '🍚 Рис с овощами',
    '🥤 Протеиновый коктейль',
  ];

  const handleAnalyze = async () => {
    if (!description.trim()) {
      Alert.alert('Ошибка', 'Введите описание блюда');
      return;
    }

    if (!authToken) {
      Alert.alert('Ошибка', 'Необходимо войти в систему');
      return;
    }

    setIsAnalyzing(true);

    try {
      const result = await apiService.analyzeFoodText(authToken, description.trim());
      
      setIsAnalyzing(false);

      if (result.success && result.data) {
        const foodData = result.data.data || result.data;
        
        // Переходим на экран с результатами (без изображения)
        navigation.navigate('FoodAnalysis', {
          analysisData: foodData,
          imageUri: null, // Нет изображения для ручного ввода
          mealType: mealType,
          date: selectedDate,
        });
      } else {
        Alert.alert(
          'Ошибка анализа',
          result.error || 'Не удалось проанализировать описание. Попробуйте уточнить детали.'
        );
      }
    } catch (error: any) {
      setIsAnalyzing(false);
      Alert.alert('Ошибка', 'Произошла ошибка при анализе');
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
          <BackButton onPress={() => navigation.goBack()} />
          
          <View style={styles.content}>
            {/* Заголовок */}
            <View style={styles.header}>
              <Animated.Text 
                style={[
                  styles.emoji,
                  isAnalyzing && { transform: [{ scale: pulseAnim }] }
                ]}
              >
                {isAnalyzing ? '🤖' : '✍️'}
              </Animated.Text>
              <Text style={styles.title}>
                {isAnalyzing ? 'Анализируем...' : 'Опишите блюдо'}
              </Text>
              <Text style={styles.subtitle}>
                {isAnalyzing 
                  ? 'ИИ определяет калории и нутриенты' 
                  : 'Введите название и вес блюда для точного расчёта'}
              </Text>
            </View>

            {/* Поле ввода */}
            <View style={styles.inputContainer}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>Что вы съели?</Text>
                <Text style={styles.characterCount}>{description.length}/100</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Например: яичница из 3-х яиц"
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
            {!isAnalyzing && (
              <View style={styles.examplesSection}>
                <Text style={styles.examplesTitle}>Или выберите пример:</Text>
                <View style={styles.examplesGrid}>
                  {quickExamples.map((example, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.exampleChip}
                      onPress={() => handleQuickExample(example)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.exampleText}>{example}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Советы */}
            {!isAnalyzing && (
              <View style={styles.tipsCard}>
                <Text style={styles.tipsTitle}>💡 Для лучшего результата:</Text>
                <Text style={styles.tip}>• Укажите вес или количество (например, "200г", "2 шт")</Text>
                <Text style={styles.tip}>• Опишите способ приготовления (жареное, вареное)</Text>
                <Text style={styles.tip}>• Добавьте основные ингредиенты</Text>
              </View>
            )}

            {/* Кнопка анализа */}
            <TouchableOpacity
              style={[styles.analyzeButton, isAnalyzing && styles.analyzeButtonDisabled]}
              onPress={handleAnalyze}
              disabled={isAnalyzing || !description.trim()}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isAnalyzing 
                  ? ['#9CA3AF', '#6B7280'] 
                  : description.trim() 
                    ? ['#10B981', '#059669']
                    : ['#E5E7EB', '#D1D5DB']
                }
                style={styles.analyzeGradient}
              >
                <Text style={[
                  styles.analyzeButtonText,
                  (!description.trim() && !isAnalyzing) && styles.analyzeButtonTextDisabled
                ]}>
                  {isAnalyzing ? '⏳ Анализируем...' : '✨ Проанализировать'}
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
  content: {
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  emoji: {
    fontSize: 72,
    marginBottom: 16,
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
    shadowColor: '#10B981',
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

