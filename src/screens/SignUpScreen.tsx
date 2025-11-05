import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AuthInput from '../components/AuthInput';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';

const SignUpScreen = ({ navigation }: any) => {
  const { userData, updateMultipleFields, registerUser } = useOnboarding();
  // Предзаполняем имя, если пользователь уже прошел опрос
  const [name, setName] = useState(userData.name || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, label: '', color: '#e5e7eb' };
    
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;

    if (strength <= 2) return { strength: 1, label: 'Слабый', color: '#ef4444' };
    if (strength <= 3) return { strength: 2, label: 'Средний', color: '#f59e0b' };
    return { strength: 3, label: 'Сильный', color: '#10b981' };
  };

  const passwordStrength = getPasswordStrength(password);

  const handleSignUp = async () => {
    // Сброс ошибок
    setNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');

    // Валидация
    let hasError = false;

    if (!name.trim()) {
      setNameError('Введите имя');
      hasError = true;
    } else if (name.trim().length < 2) {
      setNameError('Имя должно быть минимум 2 символа');
      hasError = true;
    }

    if (!email) {
      setEmailError('Введите email');
      hasError = true;
    } else if (!validateEmail(email)) {
      setEmailError('Некорректный формат email');
      hasError = true;
    }

    if (!password) {
      setPasswordError('Введите пароль');
      hasError = true;
    } else if (password.length < 6) {
      setPasswordError('Пароль должен быть минимум 6 символов');
      hasError = true;
    }

    if (!confirmPassword) {
      setConfirmPasswordError('Подтвердите пароль');
      hasError = true;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError('Пароли не совпадают');
      hasError = true;
    }

    if (hasError) return;

    // Регистрация на бэкенде сразу
    setIsLoading(true);
    
    try {
      console.log('Starting registration...');
      
      // Подготавливаем данные для регистрации
      // Включаем ВСЕ данные из опроса (если они есть) + новые данные авторизации
      const registrationData = {
        // Обязательные поля
        email: email.trim().toLowerCase(),
        password: password,
        name: name.trim(),
        
        // Опциональные поля из опроса (если пользователь уже проходил)
        gender: userData.gender,
        activityLevel: userData.activityLevel,
        referralSource: userData.referralSource,
        height: userData.height,
        weight: userData.weight,
        goal: userData.goal,
        targetWeight: userData.targetWeight,
        speed: userData.speed,
        dietType: userData.dietType,
        weightFluctuation: userData.weightFluctuation,
      };
      
      console.log('Registration data prepared:', {
        email: registrationData.email,
        name: registrationData.name,
        hasPassword: !!registrationData.password,
        hasProfileData: !!(userData.gender || userData.height || userData.weight)
      });
      
      // Отправляем регистрацию на бэкенд (передаем данные напрямую)
      const result = await registerUser(registrationData);
      
      console.log('Registration result:', result);
      
      setIsLoading(false);
      
      // Проверяем, что result существует и имеет нужную структуру
      if (!result) {
        console.error('Result is undefined or null');
        Alert.alert(
          'Ошибка',
          'Не удалось получить ответ от сервера. Проверьте, что бэкенд запущен на http://localhost:3000'
        );
        return;
      }
      
      if (result.success) {
        // Проверяем, прошел ли пользователь опрос
        const hasCompletedSurvey = !!(userData.gender || userData.height || userData.weight);
        
        if (hasCompletedSurvey) {
          // Пользователь уже прошел опрос - просто показываем успех
          Alert.alert(
            'Поздравляем! 🎉',
            'Ваш аккаунт успешно создан с персонализированным профилем!',
            [
              {
                text: 'Начать',
                onPress: () => navigation.navigate('Welcome')
              }
            ]
          );
        } else {
          // Пользователь не проходил опрос - предлагаем
          Alert.alert(
            'Успешно! 🎉',
            'Ваш аккаунт создан! Хотите пройти небольшой опрос для персонализации?',
            [
              {
                text: 'Пропустить',
                style: 'cancel',
                onPress: () => navigation.navigate('Welcome')
              },
              {
                text: 'Пройти опрос',
                onPress: () => navigation.navigate('Gender')
              }
            ]
          );
        }
      } else {
        // Обработка ошибок от сервера
        const errorMessage = result.error || 'Не удалось создать аккаунт';
        
        console.error('Registration error:', errorMessage);
        
        // Специальная обработка для конфликта email
        if (errorMessage.includes('409') || errorMessage.includes('exist') || errorMessage.includes('already')) {
          setEmailError('Этот email уже используется');
          Alert.alert('Ошибка', 'Пользователь с таким email уже существует. Попробуйте войти.');
        } else {
          Alert.alert('Ошибка регистрации', errorMessage);
        }
      }
    } catch (error: any) {
      console.error('Registration exception:', error);
      setIsLoading(false);
      
      // Более детальное сообщение об ошибке
      const errorMsg = error?.message || error?.toString() || 'Неизвестная ошибка';
      
      Alert.alert(
        'Ошибка',
        `Не удалось зарегистрироваться:\n${errorMsg}\n\nПроверьте:\n1. Бэкенд запущен на http://localhost:3000\n2. Подключение к интернету`
      );
    }
  };

  const isFormValid = 
    name.trim().length >= 2 &&
    email && 
    validateEmail(email) && 
    password.length >= 6 && 
    password === confirmPassword;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <BackButton onPress={() => navigation.goBack()} />

          <View style={styles.headerContainer}>
            <View style={styles.emojiContainer}>
              <LinearGradient
                colors={['#414D5415', '#414D5408']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.emojiGradient}
              >
                <Text style={styles.emoji}>🎉</Text>
              </LinearGradient>
            </View>
            <Text style={styles.title}>Создайте аккаунт</Text>
            <Text style={styles.subtitle}>
              Присоединяйтесь к нам и начните свой путь к цели
            </Text>
          </View>

          <View style={styles.formContainer}>
            <AuthInput
              label="Имя"
              icon="👤"
              value={name}
              onChangeText={(text) => {
                setName(text);
                setNameError('');
              }}
              error={nameError}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              placeholder="Ваше имя"
              placeholderTextColor="#9ca3af"
            />

            <AuthInput
              label="Email"
              icon="✉️"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setEmailError('');
              }}
              error={emailError}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              placeholder="your@email.com"
              placeholderTextColor="#9ca3af"
            />

            <View>
              <AuthInput
                label="Пароль"
                icon="🔒"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordError('');
                }}
                error={passwordError}
                isPassword
                autoComplete="password-new"
                textContentType="newPassword"
                placeholder="••••••••"
                placeholderTextColor="#9ca3af"
              />
              
              {password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3].map((bar) => (
                      <View
                        key={bar}
                        style={[
                          styles.strengthBar,
                          bar <= passwordStrength.strength && { backgroundColor: passwordStrength.color }
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.strengthLabel, { color: passwordStrength.color }]}>
                    {passwordStrength.label}
                  </Text>
                </View>
              )}
            </View>

            <AuthInput
              label="Подтвердите пароль"
              icon="🔐"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                setConfirmPasswordError('');
              }}
              error={confirmPasswordError}
              isPassword
              autoComplete="password-new"
              textContentType="newPassword"
              placeholder="••••••••"
              placeholderTextColor="#9ca3af"
            />

            <TouchableOpacity
              style={[
                styles.signUpButton,
                (!isFormValid || isLoading) && styles.signUpButtonDisabled
              ]}
              onPress={handleSignUp}
              disabled={!isFormValid || isLoading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isFormValid && !isLoading ? ['#414D54', '#2d3640'] : ['#d1d5db', '#9ca3af']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradientButton}
              >
                <Text style={styles.signUpButtonText}>
                  {isLoading ? 'Создание...' : 'Создать аккаунт'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Уже есть аккаунт? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>Войти</Text>
              </TouchableOpacity>
            </View>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  emojiContainer: {
    marginBottom: 24,
  },
  emojiGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 56,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 17,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  formContainer: {
    width: '100%',
  },
  strengthContainer: {
    marginTop: -12,
    marginBottom: 20,
    marginLeft: 4,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  signUpButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#414D54',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 24,
    marginTop: 8,
  },
  signUpButtonDisabled: {
    shadowOpacity: 0.1,
  },
  gradientButton: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signUpButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  loginText: {
    fontSize: 15,
    color: COLORS.textLight,
  },
  loginLink: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default SignUpScreen;

