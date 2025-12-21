import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { CommonActions } from '@react-navigation/native';
import AuthInput from '../components/AuthInput';
import BackButton from '../components/BackButton';
import GoogleSignInButton from '../components/GoogleSignInButton';
import AppleSignInButton from '../components/AppleSignInButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import {
  PhoneCountry,
  validatePhoneByCountry,
  formatPhoneForAPIByCountry,
  formatPhoneWithMaskByCountry,
} from '../utils/phoneValidator';

const SignUpScreen = ({ navigation }: any) => {
  const { userData } = useOnboarding();
  const { t, language } = useLanguage();
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>(
    language === 'en' ? 'en' : language === 'kz' ? 'kz' : 'ru'
  );

  const countryOptions: { code: PhoneCountry; flag: string; dial: string }[] = [
    { code: 'ru', flag: '🇷🇺', dial: '+7' },
    { code: 'kz', flag: '🇰🇿', dial: '+7' },
    { code: 'en', flag: '🇺🇸', dial: '+1' },
  ];

  const currentCountry = countryOptions.find((c) => c.code === phoneCountry) ?? countryOptions[0];
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);

  const handleSelectCountry = (code: PhoneCountry) => {
    setPhoneCountry(code);
    setPhone('');
    setPhoneError('');
    setShowCountryDropdown(false);
  };

  const getPhonePlaceholder = () => {
    if (phoneCountry === 'en') {
      return '(555) 123-4567';
    }
    return '(999) 123-45-67';
  };

  const handleSignUp = async () => {
    // Сброс ошибок
    setPhoneError('');

    // Валидация
    if (!phone) {
      setPhoneError(t('signup.phoneError') as string);
      return;
    } else if (!validatePhoneByCountry(phone, phoneCountry)) {
      setPhoneError(t('signup.phoneErrorFormat') as string);
      return;
    }

    // Подготавливаем данные для будущей регистрации (после верификации кода)
    // Имя берем из userData (из опроса)
    const registrationData = {
      phone: formatPhoneForAPIByCountry(phone, phoneCountry),
      name: userData.name || '',
      gender: userData.gender,
      activityLevel: userData.activityLevel,
      referralSource: userData.referralSource,
      height: userData.height,
      weight: userData.weight,
      goal: userData.goal,
      targetWeight: userData.targetWeight,
      dietType: userData.dietType,
      weightFluctuation: userData.weightFluctuation,
    };

    const phoneNumber = registrationData.phone.replace(/\D/g, '');

    // Сразу переходим на экран ввода кода
    // Код будет отправлен автоматически на экране VerificationCodeScreen
    navigation.navigate('VerificationCode', {
      phone: phoneNumber,
      mode: 'signup',
      registrationData,
      sentCode: null, // Код будет отправлен на экране верификации
    });
  };

  const isFormValid = phone && validatePhoneByCountry(phone, phoneCountry);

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
          onScrollBeginDrag={() => setShowCountryDropdown(false)}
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
            <Text style={styles.title}>{t('signup.title')}</Text>
            <Text style={styles.subtitle}>
              {t('signup.subtitle')}
            </Text>
          </View>

          <View style={styles.formContainer}>
            <AuthInput
              label={t('signup.phoneLabel') as string}
              icon="📱"
              value={phone}
              onChangeText={(text) => {
                const formatted = formatPhoneWithMaskByCountry(text, phoneCountry);
                setPhone(formatted);
                setPhoneError('');
              }}
              error={phoneError}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              placeholder={getPhonePlaceholder()}
              placeholderTextColor="#9ca3af"
              leftElement={
                <View style={styles.countrySelectorWrapper}>
                  <TouchableOpacity
                    style={styles.countryButton}
                    onPress={() => setShowCountryDropdown((prev) => !prev)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.countryFlag}>{currentCountry.flag}</Text>
                    <Text style={styles.countryDial}>{currentCountry.dial}</Text>
                    <Text style={styles.countryChevron}>▾</Text>
                  </TouchableOpacity>
                  {showCountryDropdown && (
                    <View style={styles.countryDropdown}>
                      {countryOptions.map((option) => (
                        <TouchableOpacity
                          key={option.code}
                          style={[
                            styles.countryDropdownItem,
                            phoneCountry === option.code && styles.countryDropdownItemActive,
                          ]}
                          onPress={() => handleSelectCountry(option.code)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.countryFlag}>{option.flag}</Text>
                          <Text
                            style={[
                              styles.countryDropdownText,
                              phoneCountry === option.code && styles.countryDropdownTextActive,
                            ]}
                          >
                            {option.dial}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              }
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
                  {isLoading ? t('signup.sending') : t('signup.getCode')}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>{t('login.or') || 'или'}</Text>
              <View style={styles.divider} />
            </View>

            <GoogleSignInButton
              title={t('signup.googleSignUp') as string || 'Зарегистрироваться через Google'}
              mode="signup"
              onSuccess={() => {
                console.log('🚀 SignUpScreen onSuccess called - navigating to GoogleSignUpLoading');
                // Теперь все экраны в одном стеке, навигация должна работать без проблем
                try {
                  navigation.navigate('GoogleSignUpLoading' as never);
                  console.log('✅ Navigation to GoogleSignUpLoading successful');
                } catch (e) {
                  console.error('❌ Navigation error:', e);
                  // Fallback через dispatch
                  try {
                    navigation.dispatch(
                      CommonActions.navigate({
                        name: 'GoogleSignUpLoading',
                      })
                    );
                    console.log('✅ Navigation via dispatch successful');
                  } catch (e2) {
                    console.error('❌ Dispatch navigation error:', e2);
                  }
                }
              }}
              onError={() => {}}
            />

            {Platform.OS === 'ios' && (
              <AppleSignInButton
                title={String(t('signup.appleSignUp'))}
                onSuccess={() => {
                  console.log('✅ Apple signup successful - navigating to GoogleSignUpLoading');
                  try {
                    // Навигируем на экран загрузки, чтобы загрузить все данные
                    navigation.navigate('GoogleSignUpLoading' as never);
                  } catch (error) {
                    console.error('Navigation error:', error);
                    // Fallback: пробуем через dispatch
                    try {
                      navigation.dispatch(
                        CommonActions.navigate({
                          name: 'GoogleSignUpLoading',
                        })
                      );
                    } catch (e) {
                      console.error('Fallback navigation failed:', e);
                    }
                  }
                }}
                onError={() => {}}
              />
            )}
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
    paddingBottom: 100,
    overflow: 'visible',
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
    overflow: 'visible',
    zIndex: 1,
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
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: COLORS.textLight,
    fontWeight: '600',
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  signupText: {
    fontSize: 15,
    color: COLORS.textLight,
  },
  signupLink: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 6,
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
  countrySelectorWrapper: {
    position: 'relative',
    zIndex: 9999,
    elevation: 9999,
  },
  countryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(156,163,175,0.6)',
    backgroundColor: '#F9FAFB',
    marginRight: 4,
  },
  countryFlag: {
    fontSize: 18,
    marginRight: 6,
  },
  countryDial: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginRight: 4,
  },
  countryChevron: {
    fontSize: 10,
    color: COLORS.textLight,
  },
  countryDropdown: {
    position: 'absolute',
    top: 38,
    left: 0,
    minWidth: 100,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 4,
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 9999,
    zIndex: 10000,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  countryDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  countryDropdownItemActive: {
    backgroundColor: 'rgba(65,77,84,0.08)',
  },
  countryDropdownText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginLeft: 6,
  },
  countryDropdownTextActive: {
    color: COLORS.text,
  },
});

export default SignUpScreen;

