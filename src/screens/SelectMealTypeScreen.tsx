import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { MealType } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const SelectMealTypeScreen = ({ navigation, route }: any) => {
  const { t } = useLanguage();
  
  // Используем локальную дату вместо UTC для корректной работы в разных часовых поясах
  const getLocalDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const selectedDate = route?.params?.date || getLocalDateString();

  const MEAL_OPTIONS: Array<{
    type: MealType;
    label: string;
    emoji: string;
    description: string;
    color: string[];
  }> = [
    {
      type: 'breakfast',
      label: t('selectMealType.breakfast'),
      emoji: '🌅',
      description: t('selectMealType.breakfastDesc'),
      color: ['#F59E0B', '#D97706'],
    },
    {
      type: 'lunch',
      label: t('selectMealType.lunch'),
      emoji: '☀️',
      description: t('selectMealType.lunchDesc'),
      color: ['#10B981', '#059669'],
    },
    {
      type: 'snack',
      label: t('selectMealType.snack'),
      emoji: '🍎',
      description: t('selectMealType.snackDesc'),
      color: ['#3B82F6', '#2563EB'],
    },
    {
      type: 'dinner',
      label: t('selectMealType.dinner'),
      emoji: '🌙',
      description: t('selectMealType.dinnerDesc'),
      color: ['#8B5CF6', '#7C3AED'],
    },
  ];

  const handleSelectMealType = (mealType: MealType) => {
    navigation.navigate('AddMeal', { mealType, date: selectedDate });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackButton onPress={() => navigation.goBack()} />
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.emoji}>🍽️</Text>
          <Text style={styles.title}>{t('selectMealType.title')}</Text>
          <Text style={styles.subtitle}>
            {t('selectMealType.subtitle')}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {MEAL_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.type}
              style={styles.optionCard}
              onPress={() => handleSelectMealType(option.type)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={option.color}
                style={styles.optionGradient}
              >
                <View style={styles.optionContent}>
                  <Text style={styles.optionEmoji}>{option.emoji}</Text>
                  <View style={styles.optionTextContainer}>
                    <Text style={styles.optionLabel}>{option.label}</Text>
                    <Text style={styles.optionDescription}>{option.description}</Text>
                  </View>
                  <Text style={styles.optionChevron}>›</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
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
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 24,
  },
  optionsContainer: {
    paddingHorizontal: 24,
  },
  optionCard: {
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  optionGradient: {
    padding: 24,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionEmoji: {
    fontSize: 40,
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  optionChevron: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default SelectMealTypeScreen;

