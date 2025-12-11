import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Animated, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen } from '../utils/responsive';

const CaloriesModeScreen = ({ navigation }) => {
  const { userData, updateUserData, googleAuthData, registerWithGoogle, setIsNewUserInOnboarding } = useOnboarding();
  const { t } = useLanguage();
  const [selectedMode, setSelectedMode] = useState(
    userData.useManualCalories ? 'manual' : 'auto'
  );
  const [manualCalories, setManualCalories] = useState(
    userData.manualDailyCalories ? String(userData.manualDailyCalories) : ''
  );
  const [isFocused, setIsFocused] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const handleModeSelect = (mode) => {
    setSelectedMode(mode);
    updateUserData('useManualCalories', mode === 'manual');
    
    if (mode === 'auto') {
      updateUserData('manualDailyCalories', '');
      setManualCalories('');
    }
  };

  const handleCaloriesChange = (value) => {
    // Только цифры
    const cleaned = value.replace(/[^0-9]/g, '');
    setManualCalories(cleaned);
    
    if (cleaned) {
      updateUserData('manualDailyCalories', parseInt(cleaned, 10));
    } else {
      updateUserData('manualDailyCalories', '');
    }
  };

  const handleNext = async () => {
    // Если выбран ручной режим, проверяем что калории введены
    if (selectedMode === 'manual' && !manualCalories) {
      return;
    }

    // Если пользователь уже вошел через Google, автоматически регистрируем
    if (googleAuthData) {
      setIsRegistering(true);
      try {
        console.log('📝 Auto-registering with Google after completing onboarding...');
        const result = await registerWithGoogle();
        
        if (result.success) {
          setIsNewUserInOnboarding(false);
        } else {
          Alert.alert('Ошибка', result.error || 'Не удалось зарегистрироваться через Google');
          setIsRegistering(false);
        }
      } catch (error) {
        console.error('Registration error:', error);
        Alert.alert('Ошибка', error.message || 'Не удалось зарегистрироваться');
        setIsRegistering(false);
      }
      return;
    }
    
    // Если нет данных Google, переходим на регистрацию через телефон
    setTimeout(() => {
      navigation.navigate('SignUp');
    }, 400);
  };

  const isValid = selectedMode === 'auto' || (selectedMode === 'manual' && manualCalories && parseInt(manualCalories, 10) > 0);

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={10}
        totalSteps={11}
      />
      
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Выберите режим питания</Text>
          <Text style={styles.subtitle}>
            Мы можем рассчитать калории автоматически или вы можете указать их вручную
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {/* Автоматический расчет */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleModeSelect('auto')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={selectedMode === 'auto' 
                ? ['#3b82f6', '#2563eb'] 
                : ['#f3f4f6', '#e5e7eb']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.optionGradient}
            >
              <View style={styles.optionContent}>
                <View style={styles.optionHeader}>
                  <Text style={[
                    styles.optionEmoji,
                    selectedMode === 'auto' && styles.optionEmojiSelected
                  ]}>
                    🤖
                  </Text>
                  <View style={styles.optionCheckbox}>
                    {selectedMode === 'auto' && (
                      <View style={styles.checkboxInner} />
                    )}
                  </View>
                </View>
                <Text style={[
                  styles.optionTitle,
                  selectedMode === 'auto' && styles.optionTitleSelected
                ]}>
                  Автоматический расчет
                </Text>
                <Text style={[
                  styles.optionDescription,
                  selectedMode === 'auto' && styles.optionDescriptionSelected
                ]}>
                  ИИ рассчитает оптимальное количество калорий на основе ваших параметров и целей
                </Text>
                <View style={styles.optionFeatures}>
                  <View style={styles.featureItem}>
                    <Text style={[
                      styles.featureIcon,
                      selectedMode === 'auto' && styles.featureIconSelected
                    ]}>✓</Text>
                    <Text style={[
                      styles.featureText,
                      selectedMode === 'auto' && styles.featureTextSelected
                    ]}>Учет вашего роста, веса и активности</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Text style={[
                      styles.featureIcon,
                      selectedMode === 'auto' && styles.featureIconSelected
                    ]}>✓</Text>
                    <Text style={[
                      styles.featureText,
                      selectedMode === 'auto' && styles.featureTextSelected
                    ]}>Персонализированные рекомендации</Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Ручной ввод */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleModeSelect('manual')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={selectedMode === 'manual' 
                ? ['#8b5cf6', '#7c3aed'] 
                : ['#f3f4f6', '#e5e7eb']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.optionGradient}
            >
              <View style={styles.optionContent}>
                <View style={styles.optionHeader}>
                  <Text style={[
                    styles.optionEmoji,
                    selectedMode === 'manual' && styles.optionEmojiSelected
                  ]}>
                    ✏️
                  </Text>
                  <View style={styles.optionCheckbox}>
                    {selectedMode === 'manual' && (
                      <View style={styles.checkboxInner} />
                    )}
                  </View>
                </View>
                <Text style={[
                  styles.optionTitle,
                  selectedMode === 'manual' && styles.optionTitleSelected
                ]}>
                  Ручной ввод
                </Text>
                <Text style={[
                  styles.optionDescription,
                  selectedMode === 'manual' && styles.optionDescriptionSelected
                ]}>
                  Укажите желаемое количество калорий в день самостоятельно
                </Text>
                
                {selectedMode === 'manual' && (
                  <View style={styles.inputContainer}>
                    <View style={styles.inputWrapper}>
                      <TextInput
                        style={styles.input}
                        placeholder="2000"
                        placeholderTextColor={COLORS.textLight}
                        value={manualCalories}
                        onChangeText={handleCaloriesChange}
                        keyboardType="numeric"
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                      />
                      <Text style={styles.inputUnit}>ккал/день</Text>
                    </View>
                    <Text style={styles.inputHint}>
                      Рекомендуется: 1500-2500 ккал для большинства людей
                    </Text>
                  </View>
                )}
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.button,
              !isValid && styles.buttonDisabled,
              (isFocused || isValid) && styles.buttonFocused
            ]}
            onPress={handleNext}
            disabled={!isValid || isRegistering}
            activeOpacity={0.8}
          >
            {isRegistering ? (
              <Text style={styles.buttonText}>Регистрация...</Text>
            ) : (
              <Text style={styles.buttonText}>Продолжить</Text>
            )}
          </TouchableOpacity>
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
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    marginTop: 20,
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
  },
  optionsContainer: {
    marginBottom: 32,
  },
  optionCard: {
    marginBottom: 20,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  optionGradient: {
    borderRadius: 24,
    padding: 24,
  },
  optionContent: {
    width: '100%',
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  optionEmoji: {
    fontSize: 48,
  },
  optionEmojiSelected: {
    transform: [{ scale: 1.1 }],
  },
  optionCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  checkboxInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#fff',
  },
  optionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  optionTitleSelected: {
    color: '#fff',
  },
  optionDescription: {
    fontSize: 15,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
    marginBottom: 16,
  },
  optionDescriptionSelected: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  optionFeatures: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textLight,
    marginRight: 10,
    width: 20,
    textAlign: 'center',
  },
  featureIconSelected: {
    color: '#fff',
  },
  featureText: {
    fontSize: 14,
    fontWeight: '400',
    color: COLORS.textLight,
    flex: 1,
  },
  featureTextSelected: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  inputContainer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: 12,
  },
  input: {
    fontSize: 36,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    minWidth: 120,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(255, 255, 255, 0.5)',
    paddingVertical: 8,
  },
  inputUnit: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginLeft: 12,
  },
  inputHint: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  buttonContainer: {
    paddingBottom: 20,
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
});

export default CaloriesModeScreen;

