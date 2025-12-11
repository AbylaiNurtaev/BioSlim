import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen, scaleHeight } from '../utils/responsive';

const TargetWeightScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [targetWeight, setTargetWeight] = useState(userData.targetWeight);
  const [isFocused, setIsFocused] = useState(false);
  const [error, setError] = useState('');
  const insets = useSafeAreaInsets();
  const isVerySmall = isVerySmallScreen();

  const getTitle = () => {
    if (userData.goal === 'lose' || userData.goal === 'похудение') return t('targetWeight.titleLose');
    if (userData.goal === 'gain' || userData.goal === 'набор массы') return t('targetWeight.titleGain');
    return t('targetWeight.titleMaintain');
  };

  // Проверка валидности целевого веса (используем useCallback чтобы избежать ре-рендеров)
  const validateTargetWeight = useCallback((value) => {
    if (!value || value.trim() === '') {
      return { valid: false, error: '' };
    }

    const currentWeight = parseFloat(userData.weight);
    const target = parseFloat(value);

    if (isNaN(currentWeight) || currentWeight <= 0) {
      return { valid: false, error: '' }; // Не можем проверить без текущего веса
    }

    if (isNaN(target) || target <= 0) {
      return { valid: false, error: 'Введите корректное значение' };
    }

    const goal = userData.goal;
    const isLose = goal === 'lose' || goal === 'похудение';
    const isGain = goal === 'gain' || goal === 'набор массы';

    if (isLose) {
      if (target >= currentWeight) {
        return { valid: false, error: `Целевой вес должен быть меньше текущего (${currentWeight} кг)` };
      }
    } else if (isGain) {
      if (target <= currentWeight) {
        return { valid: false, error: `Целевой вес должен быть больше текущего (${currentWeight} кг)` };
      }
    }

    return { valid: true, error: '' };
  }, [userData.weight, userData.goal]);

  const handleWeightChange = useCallback((value) => {
    // Удаляем все символы кроме цифр и точки
    const cleaned = value.replace(/[^0-9.]/g, '');
    setTargetWeight(cleaned);
    
    // Валидируем при вводе
    if (cleaned) {
      const validation = validateTargetWeight(cleaned);
      setError(validation.error);
    } else {
      setError('');
    }
  }, [validateTargetWeight]);

  const handleNext = useCallback(() => {
    if (!targetWeight || targetWeight.trim() === '') {
      setError('Введите целевой вес');
      return;
    }

    const validation = validateTargetWeight(targetWeight);
    setError(validation.error);
    
    if (!validation.valid) {
      return; // Не переходим дальше, если валидация не прошла
    }

    updateUserData('targetWeight', targetWeight);
    navigation.navigate('Speed');
  }, [targetWeight, validateTargetWeight, updateUserData, navigation]);

  const showButton = isFocused || targetWeight;
  
  // Используем useMemo для вычисления isValid, чтобы избежать ре-рендеров
  const isValid = useMemo(() => {
    if (!targetWeight || targetWeight.trim() === '') {
      return false;
    }
    const validation = validateTargetWeight(targetWeight);
    return validation.valid;
  }, [targetWeight, validateTargetWeight]);

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={7}
        totalSteps={10}
      />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.headerContainer, isVerySmall && styles.headerContainerSmall]}>
            <Text style={styles.title}>{getTitle()}</Text>
            <Text style={styles.subtitle}>{t('targetWeight.subtitle')}</Text>
          </View>

          <View style={[styles.inputContainer, isVerySmall && styles.inputContainerSmall]}>
            <View style={styles.inputWrapper}>
              <TextInput
                style={[styles.input, error && styles.inputError]}
                placeholder={t('targetWeight.placeholder')}
                placeholderTextColor={COLORS.textLight}
                value={targetWeight}
                onChangeText={handleWeightChange}
                keyboardType="numeric"
                onFocus={() => setIsFocused(true)}
                onBlur={() => {
                  setIsFocused(false);
                  if (targetWeight) {
                    const validation = validateTargetWeight(targetWeight);
                    setError(validation.error);
                  }
                }}
              />
              <Text style={styles.unit}>кг</Text>
            </View>
            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}
          </View>

          <View style={[styles.buttonContainer, isVerySmall && styles.buttonContainerSmall]}>
            <TouchableOpacity
              style={[
                styles.button, 
                (!isValid && !isFocused) && styles.buttonDisabled,
                isFocused && styles.buttonFocused
              ]}
              onPress={handleNext}
              disabled={!isValid}
            >
              <Text style={styles.buttonText}>{t('targetWeight.next')}</Text>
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
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 100,
    minHeight: '100%',
  },
  headerContainer: {
    marginTop: 0,
    marginBottom: 0,
  },
  headerContainerSmall: {
    marginTop: 0,
    marginBottom: 0,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  inputContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 0,
  },
  inputContainerSmall: {
    flex: 0,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 0,
    minHeight: 200,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  input: {
    fontSize: 48,
    fontWeight: '700',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
    paddingVertical: 12,
    color: COLORS.text,
    textAlign: 'center',
    minWidth: 120,
  },
  inputError: {
    borderBottomColor: '#ef4444',
  },
  unit: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.textLight,
    marginLeft: 12,
  },
  buttonContainer: {
    paddingBottom: 20,
  },
  buttonContainerSmall: {
    paddingBottom: Math.max(20, scaleHeight(20)),
  },
  button: {
    backgroundColor: COLORS.primary,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.3,
  },
  buttonDisabled: {
    backgroundColor: COLORS.textLight,
    opacity: 0.3,
  },
  buttonFocused: {
    opacity: 1,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    marginTop: 12,
    textAlign: 'center',
  },
});

export default TargetWeightScreen;

