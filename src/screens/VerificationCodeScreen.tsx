import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { apiService } from '../services/api';
import { WHATSAPP_PROFILE_ID, WHATSAPP_API_KEY } from '../config/api';

interface VerificationCodeScreenProps {
  navigation: any;
  route: {
    params: {
      phone: string;
      mode: 'login' | 'signup';
      // Для входа
      apiPhone?: string;
      // Для регистрации
      registrationData?: any;
      // Код, который вернул WhatsApp API (может быть null, если отправляется на экране)
      sentCode: string | null;
    };
  };
}

const VerificationCodeScreen = ({ navigation, route }: VerificationCodeScreenProps) => {
  const { phone, mode, apiPhone, registrationData, sentCode: initialSentCode } = route.params;
  const { registerUser, loginUser } = useOnboarding();
  const { t } = useLanguage();

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [sentCode, setSentCode] = useState(initialSentCode);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // Фокус на первый input при монтировании
  useEffect(() => {
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 100);
  }, []);

  // Отправляем код при монтировании, если он не был передан
  useEffect(() => {
    if (!sentCode && phone) {
      const phoneNumber = phone.replace(/\D/g, '');
      (async () => {
        try {
          console.log('Sending WhatsApp code on mount:', phoneNumber);
          const waResult = await apiService.sendWhatsAppCode(
            WHATSAPP_PROFILE_ID,
            WHATSAPP_API_KEY,
            phoneNumber
          );
          console.log('WhatsApp code send result:', waResult);

          if (waResult.success && waResult.data) {
            // Код может быть в data.code или просто code
            // @ts-ignore
            const code = (waResult.data as any).code || (waResult.data as any).data?.code || null;
            if (code) {
              setSentCode(code);
              console.log('Code received and set:', code);
            }
          }
        } catch (error) {
          console.error('Error sending code on mount:', error);
          // Не показываем ошибку пользователю, он может запросить повторную отправку
        }
      })();
    }
  }, [phone, sentCode]);

  // Таймер для повторной отправки кода (лимит 1 минута)
  useEffect(() => {
    if (canResend) return;

    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [canResend]);

  const handleCodeChange = (text: string, index: number) => {
    // Разрешаем только цифры
    const numericText = text.replace(/[^0-9]/g, '');
    
    if (numericText.length > 1) {
      // Если вставлен код целиком (например, из SMS)
      const digits = numericText.slice(0, 6).split('');
      const newCode = [...code];
      digits.forEach((digit, i) => {
        if (index + i < 6) {
          newCode[index + i] = digit;
        }
      });
      setCode(newCode);
      
      // Фокус на последний заполненный input
      const lastFilledIndex = Math.min(index + digits.length - 1, 5);
      if (lastFilledIndex < 5 && newCode[lastFilledIndex + 1] === '') {
        inputRefs.current[lastFilledIndex]?.focus();
      } else {
        inputRefs.current[lastFilledIndex]?.blur();
      }
      return;
    }

    const newCode = [...code];
    newCode[index] = numericText;
    setCode(newCode);

    // Автоматический переход к следующему полю
    if (numericText && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Автоматическая проверка, если все поля заполнены
    if (numericText && index === 5) {
      const fullCode = newCode.join('');
      if (fullCode.length === 6) {
        handleVerify(fullCode);
      }
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (verificationCode?: string) => {
    const codeToVerify = verificationCode || code.join('');
    
    if (codeToVerify.length !== 6) {
      // Анимация тряски при неверном коде
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start();
      
      Alert.alert(t('verification.codeError') as string, '');
      return;
    }

    // Проверяем код, который вернул WhatsApp API
    if (codeToVerify !== sentCode) {
      // Анимация тряски при неверном коде
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start();
      
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      Alert.alert(t('verification.codeInvalid') as string, t('verification.codeInvalidDesc') as string);
      return;
    }

    setIsLoading(true);

    try {
      if (mode === 'signup') {
        // Регистрируем пользователя только после успешной верификации кода
        const result = await registerUser(registrationData);

        if (result.success) {
          // App.js автоматически переключится на AuthenticatedStack когда authToken будет установлен
          // Не нужно навигировать вручную
        } else {
          Alert.alert(t('verification.registrationError') as string, result.error || t('verification.registrationErrorDesc') as string);
        }
      } else if (mode === 'login') {
        // Входим в аккаунт только после успешной верификации кода
        const phoneForApi = apiPhone || phone;
        const result = await loginUser(phoneForApi);

        if (result.success) {
          // App.js автоматически переключится на AuthenticatedStack когда authToken будет установлен
          // Не нужно навигировать вручную
        } else {
          Alert.alert(t('verification.loginError') as string, result.error || t('verification.loginErrorDesc') as string);
        }
      }
    } catch (error: any) {
      Alert.alert(t('verification.verifyError') as string, error.message || '');
    } finally {
      setIsLoading(false);
    }
  };

  const formatPhone = (phoneNumber: string): string => {
    // Форматируем номер для отображения
    const cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.length === 11 && cleaned.startsWith('7')) {
      return `+7 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7, 9)}-${cleaned.slice(9)}`;
    }
    return phoneNumber;
  };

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
                <Text style={styles.emoji}>🔐</Text>
              </LinearGradient>
            </View>
            <Text style={styles.title}>{t('verification.title')}</Text>
            <Text style={styles.subtitle}>
              {t('verification.subtitle')}{'\n'}
              <Text style={styles.phoneText}>{formatPhone(phone)}</Text>
            </Text>
          </View>

          <Animated.View
            style={[
              styles.codeContainer,
              {
                transform: [{ translateX: shakeAnim }],
              },
            ]}
          >
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputRefs.current[index] = ref;
                }}
                style={[
                  styles.codeInput,
                  digit && styles.codeInputFilled,
                  isLoading && styles.codeInputDisabled,
                ]}
                value={digit}
                onChangeText={(text) => handleCodeChange(text, index)}
                onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                editable={!isLoading}
                autoFocus={index === 0}
              />
            ))}
          </Animated.View>

          <TouchableOpacity
            style={[
              styles.verifyButton,
              (code.join('').length !== 6 || isLoading) && styles.verifyButtonDisabled,
            ]}
            onPress={() => handleVerify()}
            disabled={code.join('').length !== 6 || isLoading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={
                code.join('').length === 6 && !isLoading
                  ? ['#414D54', '#2d3640']
                  : ['#d1d5db', '#9ca3af']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              <Text style={styles.verifyButtonText}>
                {isLoading ? t('verification.checking') : t('verification.confirm')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>{t('verification.resendText')}</Text>
            <TouchableOpacity
              onPress={async () => {
                if (!canResend || isLoading) return;
                try {
                  setIsLoading(true);
                  const waResult = await apiService.sendWhatsAppCode(
                    WHATSAPP_PROFILE_ID,
                    WHATSAPP_API_KEY,
                    phone
                  );
                  console.log('WhatsApp resend result:', waResult);
                  if (waResult.success && waResult.data) {
                    // @ts-ignore
                    const newCode = (waResult.data as any).code || (waResult.data as any).data?.code || null;
                    if (newCode) {
                      setSentCode(newCode);
                    }
                  }
                  setResendCooldown(60);
                  setCanResend(false);
                } catch (err) {
                  console.error('WhatsApp resend error:', err);
                  Alert.alert(t('verification.resendError') as string, '');
                } finally {
                  setIsLoading(false);
                }
              }}
              disabled={!canResend || isLoading}
            >
              <Text style={styles.resendLink}>
                {canResend ? t('verification.resendLink') : `${t('verification.resendCooldown')} ${resendCooldown} ${t('verification.resendCooldownSeconds')}`}
              </Text>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 48,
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
  phoneText: {
    fontWeight: '700',
    color: COLORS.text,
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  codeInput: {
    width: 48,
    height: 64,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  codeInputFilled: {
    borderColor: COLORS.primary,
    backgroundColor: '#F9FAFB',
  },
  codeInputDisabled: {
    opacity: 0.5,
  },
  verifyButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#414D54',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 24,
  },
  verifyButtonDisabled: {
    shadowOpacity: 0.1,
  },
  gradientButton: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  resendText: {
    fontSize: 15,
    color: COLORS.textLight,
  },
  resendLink: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default VerificationCodeScreen;

