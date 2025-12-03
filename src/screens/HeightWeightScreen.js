import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import ModernInput from '../components/ModernInput';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const HeightWeightScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t, language } = useLanguage();
  const isEnglish = language === 'en';
  
  // Для английского: рост в футах/дюймах, вес в фунтах
  // Для остальных: рост в см, вес в кг
  const [height, setHeight] = useState(userData.height || '');
  const [weight, setWeight] = useState(userData.weight || '');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [weightLbs, setWeightLbs] = useState('');

  // Конвертация футов/дюймов в см
  const convertFeetInchesToCm = (feet, inches) => {
    const feetNum = parseFloat(feet) || 0;
    const inchesNum = parseFloat(inches) || 0;
    const totalInches = feetNum * 12 + inchesNum;
    return Math.round(totalInches * 2.54);
  };

  // Конвертация фунтов в кг
  const convertLbsToKg = (lbs) => {
    const lbsNum = parseFloat(lbs) || 0;
    return (lbsNum * 0.453592).toFixed(1);
  };

  // Конвертация см в футы/дюймы (для отображения)
  const convertCmToFeetInches = (cm) => {
    const cmNum = parseFloat(cm) || 0;
    const totalInches = cmNum / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return { feet: feet.toString(), inches: inches.toString() };
  };

  // Конвертация кг в фунты (для отображения)
  const convertKgToLbs = (kg) => {
    const kgNum = parseFloat(kg) || 0;
    return Math.round(kgNum / 0.453592).toString();
  };

  // Инициализация и конвертация значений при изменении языка
  useEffect(() => {
    if (isEnglish) {
      // Конвертируем см в футы/дюймы
      if (userData.height) {
        const converted = convertCmToFeetInches(userData.height);
        setHeightFeet(converted.feet);
        setHeightInches(converted.inches);
      }
      // Конвертируем кг в фунты
      if (userData.weight) {
        setWeightLbs(convertKgToLbs(userData.weight));
      }
    } else {
      // Для не-английского: используем метрическую систему
      if (userData.height) {
        setHeight(userData.height);
      }
      if (userData.weight) {
        setWeight(userData.weight);
      }
    }
  }, [isEnglish, userData.height, userData.weight]);

  const handleNext = () => {
    let heightForAPI = height;
    let weightForAPI = weight;

    // Конвертируем для английского языка
    if (isEnglish) {
      if (heightFeet && heightInches) {
        heightForAPI = convertFeetInchesToCm(heightFeet, heightInches).toString();
      }
      if (weightLbs) {
        weightForAPI = convertLbsToKg(weightLbs);
      }
    }

    // Сохраняем в см и кг для API
    updateUserData('height', heightForAPI);
    updateUserData('weight', weightForAPI);
    navigation.navigate('Goal');
  };

  // Валидация для английского и других языков
  const isValid = isEnglish
    ? (heightFeet && heightInches && parseFloat(heightFeet) > 0 && parseFloat(heightInches) >= 0 && parseFloat(heightInches) < 12 && weightLbs && parseFloat(weightLbs) > 0)
    : (height && weight && parseFloat(height) > 0 && parseFloat(weight) > 0);

  // Расчет BMI для показа (всегда в метрической системе)
  const getBMI = () => {
    let heightInCm, weightInKg;

    if (isEnglish) {
      if (!heightFeet || !heightInches || !weightLbs) return null;
      heightInCm = convertFeetInchesToCm(heightFeet, heightInches);
      weightInKg = parseFloat(convertLbsToKg(weightLbs));
    } else {
      if (!height || !weight) return null;
      heightInCm = parseFloat(height);
      weightInKg = parseFloat(weight);
    }

    if (!heightInCm || !weightInKg || heightInCm <= 0 || weightInKg <= 0) return null;
    
    const heightInMeters = heightInCm / 100;
    const bmi = weightInKg / (heightInMeters * heightInMeters);
    return bmi.toFixed(1);
  };

  const getBMICategory = (bmi) => {
    if (!bmi) return null;
    if (bmi < 18.5) return { text: t('heightWeight.underweight'), color: '#3b82f6' };
    if (bmi < 25) return { text: t('heightWeight.normal'), color: '#10b981' };
    if (bmi < 30) return { text: t('heightWeight.overweight'), color: '#f59e0b' };
    return { text: t('heightWeight.obesity'), color: '#ef4444' };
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
            <Text style={styles.title}>{t('heightWeight.title')}</Text>
            <Text style={styles.subtitle}>
              {t('heightWeight.subtitle')}
            </Text>
          </View>

          <View style={styles.inputsContainer}>
            {isEnglish ? (
              <>
                {/* Рост в футах и дюймах для английского */}
                <View style={styles.dualInputContainer}>
                  <View style={styles.dualInputWrapper}>
                    <Text style={styles.dualInputLabel}>{t('heightWeight.height')}</Text>
                    <View style={styles.dualInputRow}>
                      <View style={styles.dualInputItem}>
                        <TextInput
                          style={styles.dualInput}
                          placeholder="5"
                          value={heightFeet}
                          onChangeText={setHeightFeet}
                          keyboardType="numeric"
                          placeholderTextColor="#9ca3af"
                        />
                        <Text style={styles.dualInputUnit}>ft</Text>
                      </View>
                      <View style={styles.dualInputItem}>
                        <TextInput
                          style={styles.dualInput}
                          placeholder="10"
                          value={heightInches}
                          onChangeText={setHeightInches}
                          keyboardType="numeric"
                          placeholderTextColor="#9ca3af"
                        />
                        <Text style={styles.dualInputUnit}>in</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Вес в фунтах для английского */}
                <ModernInput
                  label={t('heightWeight.weight')}
                  unit={t('heightWeight.weightUnit')}
                  icon="⚖️"
                  placeholder={t('heightWeight.weightPlaceholder')}
                  value={weightLbs}
                  onChangeText={setWeightLbs}
                  color="#8b5cf6"
                />
              </>
            ) : (
              <>
                <ModernInput
                  label={t('heightWeight.height')}
                  unit={t('heightWeight.heightUnit')}
                  icon="📏"
                  placeholder={t('heightWeight.heightPlaceholder')}
                  value={height}
                  onChangeText={setHeight}
                  color="#3b82f6"
                />

                <ModernInput
                  label={t('heightWeight.weight')}
                  unit={t('heightWeight.weightUnit')}
                  icon="⚖️"
                  placeholder={t('heightWeight.weightPlaceholder')}
                  value={weight}
                  onChangeText={setWeight}
                  color="#8b5cf6"
                />
              </>
            )}
          </View>

          {bmi && bmiCategory && (
            <View style={[styles.bmiContainer, { borderColor: bmiCategory.color }]}>
              <View style={styles.bmiHeader}>
                <Text style={styles.bmiLabel}>{t('heightWeight.bmiLabel')}</Text>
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
              {t('heightWeight.info')}
            </Text>
          </View>
        </ScrollView>

        <TouchableOpacity
          style={[styles.button, !isValid && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={!isValid}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>{t('heightWeight.continue')}</Text>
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
  dualInputContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  dualInputWrapper: {
    width: '100%',
  },
  dualInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 16,
  },
  dualInputRow: {
    flexDirection: 'row',
    gap: 16,
  },
  dualInputItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    borderBottomWidth: 2,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 8,
  },
  dualInput: {
    fontSize: 48,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    padding: 0,
    minHeight: 60,
  },
  dualInputUnit: {
    fontSize: 24,
    fontWeight: '600',
    color: '#9ca3af',
    marginLeft: 8,
  },
});

export default HeightWeightScreen;

