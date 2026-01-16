import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useSSO, useAuth, useUser } from '@clerk/clerk-expo';
import { useNavigation, CommonActions } from '@react-navigation/native';
import SocialButton from './SocialButton';
import { useLanguage } from '../context/LanguageContext';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService } from '../services/api';

WebBrowser.maybeCompleteAuthSession();

const useWarmUpBrowser = () => {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);
};

interface GoogleSignInButtonProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
  title?: string;
  mode?: 'login' | 'signup' | 'auto'; // 'auto' оставил для совместимости, но лучше использовать login/signup явно
}

const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ 
  onSuccess, 
  onError, 
  title, 
  mode = 'auto' 
}) => {
  const { t, language } = useLanguage();
  const { 
    googleSignIn: googleSignInApi, 
    checkEmailByGoogle, 
    setIsNewUserInOnboarding, 
    userData, 
    saveAuthToken,
    loadUserProfile,
    registerDeviceNotifications,
  } = useOnboarding();
  
  const { startSSOFlow } = useSSO();
  const { getToken, signOut } = useAuth();
  const { user } = useUser();
  const navigation = useNavigation();
  const [isLoading, setIsLoading] = useState(false);
  
  useWarmUpBrowser();

  // Определяем намерение пользователя
  const isLoginIntent = mode === 'login';
  const isSignupIntent = mode === 'signup';

  const getTranslationString = (key: string, fallback: string): string => {
    const value = t(key);
    return Array.isArray(value) ? fallback : (value || fallback);
  };

  const buttonTitle: string =
    title ||
    (isSignupIntent
      ? getTranslationString('signup.googleSignUp', 'Зарегистрироваться через Google')
      : getTranslationString('login.googleSignIn', 'Войти через Google'));

  // Хелпер для извлечения ID из токена (оставил вашу логику)
  const extractUserIdFromToken = (clerkToken: string): string | null => {
    try {
      const parts = clerkToken.split('.');
        if (parts.length === 3) {
        const base64Payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64Payload + '='.repeat((4 - base64Payload.length % 4) % 4);
          const decoded = atob(padded);
          const payload = JSON.parse(decoded);
        return payload.sub || payload.user_id || payload.userId || null;
      }
    } catch (e) {
      console.error('Error decoding token:', e);
    }
    return null;
  };

  // ---------------------------------------------------------------------------
  // ЛОГИКА ВХОДА (LOGIN)
  // ---------------------------------------------------------------------------
  const handleLoginFlow = async (
    clerkSessionToken: string, 
    userId: string
  ) => {
    console.log('🚀 Handling LOGIN flow');

    const signInResponse = await googleSignInApi({ 
      idToken: clerkSessionToken,
      userId: userId,
      isClerkToken: true 
    });

    if (!signInResponse.success) {
      throw new Error(signInResponse.error || 'Ошибка входа');
    }

    const responseData = signInResponse.data || {};
    const action = responseData.action;
    const accountExists = responseData.accountExists || action === 'account_conflict';

    // Обработка конфликта аккаунтов (аккаунт уже существует)
    // При входе автоматически разрешаем конфликт в пользу существующего аккаунта
    if (accountExists) {
      console.log('⚠️ Account conflict detected in login flow - auto-resolving');
      
      try {
        const conflictRes = await apiService.resolveAccountConflict({
          idToken: clerkSessionToken,
          isClerkToken: true,
          userId: userId,
          useExisting: true,
        });
        
        if (conflictRes.success && conflictRes.data) {
          // Сохраняем токен и загружаем профиль
          await saveAuthToken(conflictRes.data.access_token, conflictRes.data.user);
          await loadUserProfile(conflictRes.data.access_token);
          
          try {
            if (registerDeviceNotifications) await registerDeviceNotifications(language);
          } catch (e) {
            console.warn('Failed to register device notifications:', e);
          }
          
          setIsNewUserInOnboarding(false);
          setIsLoading(false);
          
          // Небольшая задержка для гарантии обновления состояния
          setTimeout(() => {
            onSuccess?.();
          }, 100);
          return;
        } else {
          throw new Error(conflictRes.error || 'Не удалось войти');
        }
      } catch (e: any) {
        console.error('Error resolving account conflict:', e);
        Alert.alert('Ошибка', e.message || 'Не удалось войти');
        setIsLoading(false);
        return;
      }
    }

    // Если аккаунт не найден или требует регистрации
    if (action === 'needs_registration' || responseData.isNewUser) {
      setIsLoading(false);
      Alert.alert(
        'Аккаунт не найден',
        'Пользователь с таким Google аккаунтом не найден. Хотите зарегистрироваться?',
        [
          { 
            text: 'Нет', 
            style: 'cancel',
            onPress: async () => {
              // Очищаем кэш Google (Clerk сессию)
              try {
                console.log('🧹 Очищаем кэш Google после отказа от регистрации');
                await signOut();
                console.log('✅ Кэш Google очищен');
              } catch (error) {
                console.error('❌ Ошибка при очистке кэша Google:', error);
              }
            }
          },
          { 
            text: 'Да, зарегистрироваться', 
            onPress: () => {
              // Переключаемся на логику регистрации, но как "новый" пользователь
              setIsLoading(true);
              handleSignupFlow(clerkSessionToken, userId, true); 
            }
          }
        ]
      );
      return;
    }

    // Успешный вход
    if (action === 'logged_in' || responseData.access_token) {
      await saveAuthToken(responseData.access_token, responseData.user);
      await loadUserProfile(responseData.access_token);
      
      try {
        if (registerDeviceNotifications) await registerDeviceNotifications(language);
      } catch (e) { console.warn(e); }

      setIsNewUserInOnboarding(false); // Явно говорим, что это не онбординг
      setIsLoading(false);
      
      // Небольшая задержка для гарантии обновления состояния
      setTimeout(() => {
        onSuccess?.();
      }, 100);
    } else {
      // Если action не распознан, сбрасываем загрузку
      console.warn('Unknown action in login flow:', action);
      setIsLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // ЛОГИКА РЕГИСТРАЦИИ (SIGNUP)
  // ---------------------------------------------------------------------------
  const handleSignupFlow = async (
    clerkSessionToken: string, 
    userId: string,
    forceNew: boolean = false // Если true, значит пришли из Login Flow
  ) => {
    console.log('🚀 Handling SIGNUP flow');

    // 1. Проверяем, заполнил ли пользователь данные онбординга (Рост, Вес и т.д.)
    // Это ключевой момент, чтобы избежать цикла редиректов
    const hasOnboardingData = userData?.name && userData?.goal && userData?.height;

    // Сначала стучимся на бэкенд проверить статус (конфликты и т.д.)
    const signInResponse = await googleSignInApi({ 
      idToken: clerkSessionToken,
      userId: userId,
      isClerkToken: true 
    });

    const responseData = signInResponse.data || {};
    const accountExists = responseData.accountExists || responseData.action === 'account_conflict';

    // СЦЕНАРИЙ: Аккаунт уже существует
    if (accountExists) {
        setIsLoading(false);
        Alert.alert(
          String(t('auth.accountExistsTitle')),
          String(t('auth.googleAccountLinked')),
          [
            { text: String(t('auth.cancel')), style: 'cancel' },
            {
                text: String(t('auth.login')),
              onPress: async () => {
                setIsLoading(true);
                
                // Если mode === 'signup', вызываем onSuccess для навигации на экран загрузки
                if (isSignupIntent) {
                  // Вызываем onSuccess, чтобы SignUpScreen мог навигировать на экран загрузки
                  onSuccess?.();
                }
                
                    // Разрешаем конфликт в пользу существующего
                try {
                        const conflictRes = await apiService.resolveAccountConflict({
                            idToken: clerkSessionToken,
                    isClerkToken: true,
                            userId: userId,
                    useExisting: true,
                  });
                        if (conflictRes.success && conflictRes.data) {
                            // Сохраняем токен асинхронно
                            saveAuthToken(conflictRes.data.access_token, conflictRes.data.user).then(() => {
                              loadUserProfile(conflictRes.data.access_token).then(() => {
                                setIsNewUserInOnboarding(false);
                                // НЕ вызываем onSuccess при mode="signup" - навигация уже произошла
                                if (!isSignupIntent) {
                                  onSuccess?.();
                                }
                              });
                            });
                        }
                    } catch (e) {
                        console.error('Account conflict resolve failed:', e);
                        setIsLoading(false);
                    }
                }
            }
        ]
        );
        return;
      }

    // СЦЕНАРИЙ: Завершение регистрации (данные опроса есть)
    // Мы находимся в конце опроса и нажали "Зарегистрироваться через Google"
    if (hasOnboardingData && !forceNew) {
      console.log('✅ Onboarding data found. Registering immediately.');
      
      // ВАЖНО: Проверяем, является ли пользователь существующим
      // googleSignInApi уже обработал существующего пользователя и сохранил токен
      const isExistingUser = responseData.isNewUser === false || 
                             responseData.action === 'logged_in' || 
                             (responseData.access_token && responseData.isNewUser === false);
      
      if (isExistingUser) {
        console.log('⚠️ Existing user detected during signup flow - showing alert');
        setIsLoading(false);
        
        // googleSignInApi уже сохранил токен и загрузил профиль для существующих пользователей
        // Просто показываем alert и переходим на главный экран
        Alert.alert(
          String(t('auth.accountExistsTitle')),
          String(t('auth.googleAccountLinked')),
          [
            { 
              text: String(t('auth.cancel')), 
              style: 'cancel',
              onPress: async () => {
                try {
                  await signOut();
                } catch (e) {
                  console.error('Error signing out:', e);
                }
              }
            },
            {
              text: String(t('auth.login')),
              onPress: async () => {
                setIsLoading(true);
                
                // Если токен еще не сохранен (крайний случай), сохраняем его
                if (responseData.access_token && responseData.user) {
                  await saveAuthToken(responseData.access_token, responseData.user);
                  await loadUserProfile(responseData.access_token);
                  
                  try {
                    if (registerDeviceNotifications) await registerDeviceNotifications(language);
                  } catch (e) {
                    console.warn('Failed to register device notifications:', e);
                  }
                }
                
                setIsNewUserInOnboarding(false);
                setIsLoading(false);
                
                // Вызываем onSuccess для навигации
                if (isSignupIntent) {
                  onSuccess?.();
                } else {
                  setTimeout(() => {
                    onSuccess?.();
                  }, 100);
                }
              }
            }
          ]
        );
        return;
      }
      
      setIsLoading(false);
      
      // Если mode === 'signup', вызываем onSuccess для навигации на экран загрузки
      if (isSignupIntent) {
        // Вызываем onSuccess - теперь все экраны в одном стеке, навигация должна работать
        onSuccess?.();
      }
      
      const onboardingToken = responseData.access_token || responseData.idToken || clerkSessionToken;
      
      // Загружаем goalDays, goalStartDate, goalEndDate из AsyncStorage если их нет в userData
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      let goalDaysValue = userData.goalDays;
      let goalStartDate = userData.goalStartDate;
      let goalEndDate = userData.goalEndDate;
      
      if (!goalDaysValue) {
        try {
          const saved = await AsyncStorage.getItem('userData_goalDays');
          if (saved) goalDaysValue = JSON.parse(saved);
        } catch (e) {}
      }
      if (!goalStartDate) {
        try {
          const saved = await AsyncStorage.getItem('userData_goalStartDate');
          if (saved) goalStartDate = JSON.parse(saved);
        } catch (e) {}
      }
      if (!goalEndDate) {
        try {
          const saved = await AsyncStorage.getItem('userData_goalEndDate');
          if (saved) goalEndDate = JSON.parse(saved);
        } catch (e) {}
      }
      
      // Вычисляем даты если есть goalDays
      if (goalDaysValue && (!goalStartDate || !goalEndDate)) {
        const now = new Date();
        if (!goalStartDate) goalStartDate = now.toISOString();
        if (!goalEndDate) {
          const endDate = new Date(now);
          endDate.setDate(endDate.getDate() + goalDaysValue);
          goalEndDate = endDate.toISOString();
        }
      }
      
      // Формируем чистый объект данных
      const finalOnboardingData: any = {
            name: userData.name,
            gender: userData.gender,
            activityLevel: userData.activityLevel,
            referralSource: userData.referralSource,
            height: userData.height,
            weight: userData.weight,
            goal: userData.goal,
            targetWeight: userData.targetWeight,
            dietType: userData.dietType,
            weightFluctuation: userData.weightFluctuation,
            useManualCalories: userData.useManualCalories || false,
      };

      if (userData.useManualCalories && userData.manualDailyCalories) {
        finalOnboardingData.manualDailyCalories = userData.manualDailyCalories;
      }
      
      // ПРИНУДИТЕЛЬНО добавляем goalDays, goalStartDate, goalEndDate
      if (goalDaysValue !== undefined && goalDaysValue !== null) {
        finalOnboardingData.goalDays = goalDaysValue;
      }
      if (goalStartDate) {
        finalOnboardingData.goalStartDate = goalStartDate;
      }
      if (goalEndDate) {
        finalOnboardingData.goalEndDate = goalEndDate;
      }
      
      console.log('🚨 GoogleSignInButton - finalOnboardingData:', JSON.stringify(finalOnboardingData, null, 2));
      console.log('🚨 GoogleSignInButton - goalDays/goalStartDate/goalEndDate:', {
        goalDays: finalOnboardingData.goalDays,
        goalStartDate: finalOnboardingData.goalStartDate,
        goalEndDate: finalOnboardingData.goalEndDate
      });

      try {
          // ИСПОЛЬЗУЕМ НОВЫЙ ФОРМАТ - объект вместо строки + второй параметр
          const completeResponse = await apiService.completeOnboarding({
            idToken: onboardingToken,
            isClerkToken: true,
            userId: userId,
            onboardingData: finalOnboardingData
          });
          
          if (completeResponse.success && completeResponse.data) {
            // Сохраняем токен асинхронно
            saveAuthToken(completeResponse.data.access_token, completeResponse.data.user).then(() => {
              loadUserProfile(completeResponse.data.access_token).then(() => {
                try {
                  if (registerDeviceNotifications) registerDeviceNotifications(language);
                } catch (e) {}
                // Устанавливаем флаг только после полного сохранения
                setIsNewUserInOnboarding(false);
              });
            });
            
            // НЕ вызываем onSuccess при mode="signup" - навигация уже произошла на GoogleSignUpLoading
            if (!isSignupIntent) {
              setIsNewUserInOnboarding(false);
              setIsLoading(false);
              onSuccess?.();
            }
          } else {
            throw new Error(completeResponse.error || 'Ошибка сохранения данных');
        }
      } catch (err) {
          setIsLoading(false);
          Alert.alert('Ошибка', 'Не удалось завершить регистрацию');
      }
            return;
          }
          
    // СЦЕНАРИЙ: Начало регистрации (данных нет)
    // Пользователь нажал "Регистрация" на стартовом экране
    console.log('🆕 No onboarding data.');
    
    // Если mode === 'signup', обрабатываем регистрацию нового пользователя
    if (isSignupIntent) {
      console.log('🚫 Signup mode: handling new user registration');
      
      setIsLoading(false);
      
      // ВАЖНО: Вызываем onSuccess ПЕРВЫМ ДЕЛОМ, чтобы навигация на экран загрузки произошла
      // ДО того, как начнется сохранение токена и App.js переключит стек
      onSuccess?.();
      
      // Проверяем action из ответа бэкенда
      const action = responseData.action;
      
      // Если бэкенд говорит, что нужна регистрация (новый пользователь)
      if (action === 'needs_registration' || responseData.isNewUser) {
        console.log('📝 New user detected, completing registration with minimal data');
        
        // Для нового пользователя нужно вызвать completeOnboarding с минимальными данными
        // Используем данные из profile, если они есть
        const profile = responseData.profile || {};
        const minimalOnboardingData: any = {
          phone: '', // Обязательное поле, но для Google регистрации не используется
          name: profile.displayName || profile.firstName || 'Пользователь',
          gender: 'male', // По умолчанию
          height: '170', // По умолчанию
          weight: '70', // По умолчанию
          goal: 'maintain', // По умолчанию
          activityLevel: 'moderate', // По умолчанию
          dietType: 'balanced', // По умолчанию
        };
        
        // Вызываем completeOnboarding асинхронно
        // Используем формат с объектом payload
        const idToken = responseData.idToken || clerkSessionToken;
        const payload = {
          idToken: idToken,
          isClerkToken: true,
          userId: userId,
          onboardingData: minimalOnboardingData,
        };
        
        // НЕ устанавливаем setIsNewUserInOnboarding(false) сразу
        // Это предотвратит раннее переключение стека в App.js
        // Флаг установится только после сохранения токена
        
        // Вызываем completeOnboarding асинхронно
        apiService.completeOnboarding(payload).then((completeResponse) => {
          if (completeResponse.success && completeResponse.data) {
            // Сохраняем токен после завершения регистрации
            saveAuthToken(completeResponse.data.access_token, completeResponse.data.user).then(() => {
              loadUserProfile(completeResponse.data.access_token).then(() => {
                try {
                  if (registerDeviceNotifications) registerDeviceNotifications(language);
                } catch (e) {
                  console.warn('Failed to register device notifications:', e);
                }
                // Устанавливаем флаг только после полного сохранения
                setIsNewUserInOnboarding(false);
              });
            });
          }
        }).catch((error) => {
          console.error('Error completing onboarding:', error);
        });
        
        // НЕ вызываем onSuccess - навигация уже произошла на GoogleSignUpLoading
        return;
      }
      
      // Если action === 'registered' или 'logged_in' - пользователь уже зарегистрирован
      if (action === 'registered' || action === 'logged_in' || responseData.access_token) {
        console.log('✅ User already registered, saving token');
        
        // onSuccess уже вызван выше, навигация на экран загрузки должна произойти
        
        // Сохраняем токен из ответа API в фоне
        const accessToken = responseData.access_token;
        if (accessToken && responseData.user) {
          // НЕ устанавливаем setIsNewUserInOnboarding(false) сразу
          // Это предотвратит раннее переключение стека в App.js
          saveAuthToken(accessToken, responseData.user).then(() => {
            loadUserProfile(accessToken).then(() => {
              try {
                if (registerDeviceNotifications) registerDeviceNotifications(language);
              } catch (e) {
                console.warn('Failed to register device notifications:', e);
              }
              // Устанавливаем флаг только после полного сохранения
              setIsNewUserInOnboarding(false);
            });
          });
        } else {
          // Если токена нет, все равно устанавливаем флаг
          setIsNewUserInOnboarding(false);
        }
        
        return;
      }
    }
    
    console.log('Redirecting to Name screen.');
    
    // Сохраняем временные данные от Google в контекст, чтобы подставить их в поля
    const email = responseData.profile?.email || user?.primaryEmailAddress?.emailAddress;
    const name = responseData.profile?.displayName || user?.fullName;
    
    if (email && checkEmailByGoogle) {
        await checkEmailByGoogle(responseData.idToken || clerkSessionToken, email, {
            name: name || '',
            userId: userId,
            onboardingToken: responseData.idToken,
            provider: 'google'
        });
    }

    // ВАЖНО: Ставим true, чтобы навигация пустила в стэк онбординга
        setIsNewUserInOnboarding(true);
        setIsLoading(false);
    
    // Ждем, чтобы App.js успел переключить стек на OnboardingStack
    // Затем навигируем на Name (не вызываем onSuccess, т.к. делаем навигацию вручную)
        setTimeout(() => {
          try {
            // @ts-ignore - мы уверены что Name есть в OnboardingStack
            navigation.navigate('Name' as never);
            console.log('Navigation to Name 1');
          } catch (e) {
            console.error('Navigation error:', e);
            // Если навигация не удалась, попробуем еще раз через небольшую задержку
            setTimeout(() => {
              try {
                // @ts-ignore
                navigation.navigate('Name' as never);
                console.log('Navigation to Name 2');
                } catch (e2) {
                    console.error('Navigation retry failed:', e2);
                }
            }, 200);
        }
    }, 150);
  };


  // ---------------------------------------------------------------------------
  // ОБРАБОТЧИК НАЖАТИЯ
  // ---------------------------------------------------------------------------
  const handlePress = useCallback(async () => {
    setIsLoading(true);
    try {
      // 1. Clerk SSO Flow
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: AuthSession.makeRedirectUri(),
      });

      if (!createdSessionId) {
        console.log('User cancelled');
              setIsLoading(false);
              return;
            }
            
      await setActive({ session: createdSessionId });
      const clerkSessionToken = await getToken();
      
      if (!clerkSessionToken || typeof clerkSessionToken !== 'string') {
        throw new Error('No token from Clerk');
      }

      // 2. Получаем UserId
      let userId = extractUserIdFromToken(clerkSessionToken);
      if (!userId && user?.id) userId = user.id;

      if (!userId) {
        // Крайний случай, ждем прогрузки юзера
        await new Promise(r => setTimeout(r, 500));
        if (user?.id) userId = user.id;
      }

      // 3. Разветвление логики
      if (isLoginIntent) {
        await handleLoginFlow(clerkSessionToken, userId || '');
      } else {
        // isSignupIntent или auto
        await handleSignupFlow(clerkSessionToken, userId || '');
      }

    } catch (error) {
      setIsLoading(false);
      const msg = error instanceof Error ? error.message : 'Ошибка авторизации';
      console.error('Google Auth Error:', msg);
      Alert.alert('Ошибка', msg);
      onError?.(msg);
    }
  }, [isLoginIntent, startSSOFlow, getToken, user, userData]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#1f2937" />
        <Text style={styles.loadingText}>{buttonTitle}...</Text>
      </View>
    );
  }

  return (
    <SocialButton
      title={buttonTitle}
      icon={require('../../assets/icons/google.webp')}
      onPress={handlePress}
      variant="google"
    />
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  loadingText: {
    marginLeft: 12,
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
  },
});

export default GoogleSignInButton;