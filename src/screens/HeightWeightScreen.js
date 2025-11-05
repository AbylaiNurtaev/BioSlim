import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import ModernInput from '../components/ModernInput';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';

const HeightWeightScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const [height, setHeight] = useState(userData.height);
  const [weight, setWeight] = useState(userData.weight);

  const handleNext = () => {
    updateUserData('height', height);
    updateUserData('weight', weight);
    navigation.navigate('Goal');
  };

  const isValid = height && weight && parseFloat(height) > 0 && parseFloat(weight) > 0;

  // Расчет BMI для показа
  const getBMI = () => {
    if (!height || !weight) return null;
    const heightInMeters = parseFloat(height) / 100;
    const bmi = parseFloat(weight) / (heightInMeters * heightInMeters);
    return bmi.toFixed(1);
  };

  const getBMICategory = (bmi) => {
    if (!bmi) return null;
    if (bmi < 18.5) return { text: 'Недостаточный вес', color: '#3b82f6' };
    if (bmi < 25) return { text: 'Нормальный вес', color: '#10b981' };
    if (bmi < 30) return { text: 'Избыточный вес', color: '#f59e0b' };
    return { text: 'Ожирение', color: '#ef4444' };
  };

  const bmi = getBMI();
  const bmiCategory = getBMICategory(bmi);

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={5}
        totalSteps={10}
      />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
        keyboardVerticalOffset={20}
      >
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.headerContainer}>
            <Text style={styles.title}>Ваши параметры</Text>
            <Text style={styles.subtitle}>
              Введите текущий рост и вес для точного расчета
            </Text>
          </View>

          <View style={styles.inputsContainer}>
            <ModernInput
              label="Рост"
              unit="см"
              icon="📏"
              placeholder="170"
              value={height}
              onChangeText={setHeight}
              color="#3b82f6"
            />

            <ModernInput
              label="Вес"
              unit="кг"
              icon="⚖️"
              placeholder="70"
              value={weight}
              onChangeText={setWeight}
              color="#8b5cf6"
            />
          </View>

          {bmi && bmiCategory && (
            <View style={[styles.bmiContainer, { borderColor: bmiCategory.color }]}>
              <View style={styles.bmiHeader}>
                <Text style={styles.bmiLabel}>Ваш индекс массы тела (BMI)</Text>
              </View>
              <View style={styles.bmiContent}>
                <Text style={[styles.bmiValue, { color: bmiCategory.color }]}>{bmi}</Text>
                <View style={[styles.bmiCategory, { backgroundColor: bmiCategory.color }]}>
                  <Text style={styles.bmiCategoryText}>{bmiCategory.text}</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.infoContainer}>
            <Text style={styles.infoIcon}>💡</Text>
            <Text style={styles.infoText}>
              Эти данные нужны для расчета вашей базовой нормы калорий и персонализированных рекомендаций
            </Text>
          </View>
        </ScrollView>

        <TouchableOpacity
          style={[styles.button, !isValid && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={!isValid}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Продолжить</Text>
          <Text style={styles.buttonEmoji}>→</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  headerContainer: {
    marginTop: 32,
    marginBottom: 32,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
  },
  inputsContainer: {
    marginBottom: 24,
  },
  bmiContainer: {
    backgroundColor: '#fefefe',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  bmiHeader: {
    marginBottom: 16,
  },
  bmiLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6b7280',
  },
  bmiContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bmiValue: {
    fontSize: 48,
    fontWeight: '800',
  },
  bmiCategory: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  bmiCategoryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#f0f9ff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    marginBottom: 24,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },
  button: {
    flexDirection: 'row',
    backgroundColor: '#3b82f6',
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 24,
    marginBottom: 24,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    backgroundColor: '#d1d5db',
    opacity: 0.6,
    shadowOpacity: 0.1,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 8,
  },
  buttonEmoji: {
    fontSize: 20,
    color: '#FFFFFF',
  },
});

export default HeightWeightScreen;

