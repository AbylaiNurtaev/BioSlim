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

// Warm browser for Android
const useWarmUpBrowser = () => {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);
};

const GoogleSignInButton = ({ onSuccess, onError, title }) => {
  const { t } = useLanguage();
  const { 
    googleSignIn: googleSignInApi, 
    checkEmailByGoogle, 
    setIsNewUserInOnboarding, 
    userData, 
    registerWithGoogle,
    saveAuthToken,
    loadUserProfile,
    registerDeviceNotifications,
  } = useOnboarding();
  const { startSSOFlow } = useSSO();
  const { getToken } = useAuth();
  const { user } = useUser();
  const navigation = useNavigation();
  const [isLoading, setIsLoading] = useState(false);
  
  useWarmUpBrowser();

  const buttonTitle = title || t('login.googleSignIn') || 'Войти через Google';

  const handlePress = useCallback(async () => {
      setIsLoading(true);
      
      try {
      console.log('🚀 Starting Google Sign-In with Clerk');

      // Шаг 1: Запуск SSO с Google через Clerk
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: AuthSession.makeRedirectUri(),
      });

      if (!createdSessionId) {
        console.log('⚠️ User cancelled Google auth');
        setIsLoading(false);
        return;
      }

      await setActive({ session: createdSessionId });
      console.log('✅ Clerk session created');
      
      // ВАЖНО: Временно устанавливаем флаг, чтобы предотвратить переключение на AuthenticatedStack
      // Пока мы не знаем, новый ли пользователь, но лучше остаться в OnboardingStack
      // Флаг будет обновлен после получения ответа от бэкенда
      setIsNewUserInOnboarding(true);

      // Шаг 2: Получаем Clerk session token
      const clerkSessionToken = await getToken();

      if (!clerkSessionToken || typeof clerkSessionToken !== 'string') {
        throw new Error('Не удалось получить токен от Clerk');
      }

      console.log('═══════════════════════════════════════════════════════');
      console.log('🔑 CLERK SESSION TOKEN');
    console.log('═══════════════════════════════════════════════════════');
      console.log('Full token (first 50 chars):', clerkSessionToken.substring(0, 50) + '...');
      console.log('Token length:', clerkSessionToken.length);
    console.log('═══════════════════════════════════════════════════════');

      // Шаг 3: Декодируем JWT токен, чтобы получить userId
      // JWT токен Clerk имеет формат: header.payload.signature
      // payload содержит sub (subject), который является userId
      let userId: string | null = null;
      
      try {
        // Декодируем base64 payload из JWT токена
        const parts = clerkSessionToken.split('.');
        console.log('Token parts count:', parts.length);
        
        if (parts.length === 3) {
          console.log('Header (first 100 chars):', parts[0].substring(0, 100));
          console.log('Payload (first 100 chars):', parts[1].substring(0, 100));
          console.log('Signature (first 50 chars):', parts[2].substring(0, 50));
          
          // В React Native используем atob для декодирования base64
          const base64Payload = parts[1];
          // Заменяем URL-safe символы на обычные base64
          const base64 = base64Payload.replace(/-/g, '+').replace(/_/g, '/');
          // Добавляем padding если нужно
          const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
          // Декодируем
          const decoded = atob(padded);
          const payload = JSON.parse(decoded);
          
          console.log('═══════════════════════════════════════════════════════');
          console.log('📋 DECODED PAYLOAD');
          console.log('═══════════════════════════════════════════════════════');
          console.log('Full payload:', JSON.stringify(payload, null, 2));
          console.log('Payload keys:', Object.keys(payload));
          console.log('sub:', payload.sub);
          console.log('user_id:', payload.user_id);
          console.log('userId:', payload.userId);
          console.log('═══════════════════════════════════════════════════════');
          
          userId = payload.sub || payload.user_id || payload.userId || null;
          console.log('✅ Extracted userId from token:', userId);
        } else {
          console.error('❌ Invalid JWT format - expected 3 parts, got:', parts.length);
        }
      } catch (decodeError) {
        console.error('═══════════════════════════════════════════════════════');
        console.error('❌ ERROR DECODING TOKEN');
        console.error('Error:', decodeError);
        console.error('Error message:', decodeError instanceof Error ? decodeError.message : String(decodeError));
        console.error('═══════════════════════════════════════════════════════');
      }

      // Если не удалось получить userId из токена, пробуем через user
      if (!userId) {
        let attempts = 0;
        const maxAttempts = 10;

        while (!userId && attempts < maxAttempts) {
          if (user?.id) {
            userId = user.id;
            break;
          }
          await new Promise(resolve => setTimeout(resolve, 300));
          attempts++;
        }

        // Если все еще нет userId, пытаемся принудительно обновить user
        if (!userId && user) {
          try {
            await user.reload();
            await new Promise(resolve => setTimeout(resolve, 500));
            if (user.id) {
              userId = user.id;
            }
          } catch (reloadError) {
            console.error('Error reloading user:', reloadError);
          }
        }
      }

      if (!userId) {
        // Если все еще нет userId, отправляем только токен - бэкенд сам получит userId
        console.log('⚠️ userId not found, sending token only - backend will extract userId');
      } else {
        console.log('✅ userId:', userId);
      }

      // Шаг 4: Отправляем Clerk session token и userId на бэкенд
      // Бэкенд должен использовать Clerk Backend API для получения Google ID Token
      // и верификации пользователя
      const requestPayload = { 
        idToken: clerkSessionToken,
        userId: userId || undefined,
        isClerkToken: true // Флаг для бэкенда, что это Clerk token
      };
      
      console.log('═══════════════════════════════════════════════════════');
      console.log('📤 PAYLOAD TO googleSignInApi');
          console.log('═══════════════════════════════════════════════════════');
      console.log('Payload:', JSON.stringify(requestPayload, null, 2));
      console.log('userId type:', typeof requestPayload.userId);
      console.log('userId value:', requestPayload.userId);
          console.log('═══════════════════════════════════════════════════════');
      
      const signInResponse = await googleSignInApi(requestPayload);

      if (!signInResponse.success) {
        throw new Error(signInResponse.error || 'Ошибка входа/регистрации на бэкенде');
      }

      // Шаг 4: Обработка ответа бэкенда
      const responseData = signInResponse.data || {};
      const isNewUser = responseData.isNewUser === true || responseData.isNewUser === 'true' || responseData.requiresOnboarding === true;
      
      // ВАЖНО: Если это новый пользователь, флаг isNewUserInOnboarding уже установлен в googleSignIn
      // Но нужно убедиться, что он установлен ДО навигации
      
      console.log('📋 Response data:', JSON.stringify(responseData, null, 2));
      console.log('🆕 isNewUser:', isNewUser);

      if (isNewUser) {
        console.log('🆕 New user detected → checking if onboarding is already completed');
        
        // Проверяем, заполнены ли данные опроса (пользователь уже прошел опрос)
        const hasCompletedOnboarding = userData?.name && 
          userData?.height && 
          userData?.weight && 
          userData?.goal && 
          userData?.speed && 
          userData?.dietType;
        
        console.log('📋 Onboarding data check:', {
          hasCompletedOnboarding,
          hasName: !!userData?.name,
          hasHeight: !!userData?.height,
          hasWeight: !!userData?.weight,
          hasGoal: !!userData?.goal,
          hasSpeed: !!userData?.speed,
          hasDietType: !!userData?.dietType,
        });
        
        if (hasCompletedOnboarding) {
          // Пользователь уже прошел опрос - сразу регистрируем с этими данными
          console.log('✅ Onboarding already completed → registering immediately with Google');
          
          // Проверяем, есть ли access_token в ответе (onboarding token)
          const onboardingToken = responseData.access_token;
          
          if (!onboardingToken) {
            throw new Error('Не получен токен для завершения регистрации');
          }
          
          // Подготавливаем данные опроса
          const onboardingData: any = {
            name: userData.name,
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
            useManualCalories: userData.useManualCalories || false,
            manualDailyCalories: userData.manualDailyCalories || undefined,
          };
          
          // Удаляем пустые поля (но сохраняем useManualCalories даже если false)
          Object.keys(onboardingData).forEach(key => {
            if (key === 'useManualCalories') {
              // Сохраняем useManualCalories всегда
              return;
            }
            if (key === 'manualDailyCalories' && onboardingData.useManualCalories) {
              // Сохраняем manualDailyCalories только если useManualCalories = true
              return;
            }
            if (!onboardingData[key] && onboardingData[key] !== 0 && onboardingData[key] !== false) {
              delete onboardingData[key];
            }
          });
          
          // Если useManualCalories = false, удаляем manualDailyCalories
          if (!onboardingData.useManualCalories && onboardingData.manualDailyCalories) {
            delete onboardingData.manualDailyCalories;
          }
          
          // Сразу вызываем completeOnboarding с токеном из ответа
          console.log('📝 Completing onboarding with token from response...');
          const completeResponse = await apiService.completeOnboarding(
            onboardingToken,
            onboardingData
          );
          
          if (completeResponse.success && completeResponse.data) {
            // Сохраняем токен и данные пользователя
            await saveAuthToken(completeResponse.data.access_token, completeResponse.data.user);
            await loadUserProfile(completeResponse.data.access_token);
            
            // Регистрация уведомлений - не критично, не блокируем переход на главный экран
            try {
              if (registerDeviceNotifications) {
                await registerDeviceNotifications();
              }
            } catch (notificationError) {
              console.warn('⚠️ Failed to register device notifications (non-critical):', notificationError);
              // Не прерываем процесс - регистрация прошла успешно
            }
            
            console.log('✅ Registration completed → navigating to Main');
            setIsNewUserInOnboarding(false);
            setIsLoading(false);
            // App.js автоматически переключится на AuthenticatedStack
            onSuccess?.();
            return;
          } else {
            throw new Error(completeResponse.error || 'Ошибка завершения регистрации');
          }
        } else {
          // Пользователь еще не прошел опрос - отправляем на опрос
          console.log('📝 Onboarding not completed → navigating to Onboarding');
          
          // Получаем email от Clerk user для сохранения
          let userEmail = '';
          if (user?.emailAddresses && user.emailAddresses.length > 0) {
            userEmail = user.emailAddresses[0].emailAddress;
          } else if (user?.primaryEmailAddress) {
            userEmail = user.primaryEmailAddress.emailAddress;
          } else if (responseData.user?.email) {
            userEmail = responseData.user.email;
          }
          
          // Сохраняем данные Google для последующей регистрации после опроса
          // Это также устанавливает isNewUserInOnboarding = true, что предотвратит переключение на AuthenticatedStack
          if (userEmail && checkEmailByGoogle) {
            // Безопасно получаем имя из разных источников
            let userName = '';
            if (user) {
              const firstName = user.firstName || '';
              const lastName = user.lastName || '';
              userName = `${firstName} ${lastName}`.trim();
            }
            if (!userName && responseData.user?.name) {
              userName = responseData.user.name;
            }
            
            // Сохраняем токен, email и userId для последующей регистрации
            await checkEmailByGoogle(clerkSessionToken, userEmail, {
              name: userName,
              userId: userId, // Сохраняем userId для последующей регистрации
            });
          }
          
          setIsLoading(false);
          // НЕ вызываем onSuccess для новых пользователей
          // Ждем немного, чтобы флаг isNewUserInOnboarding успел обновиться в App.js
          // и приложение осталось в OnboardingStack
          await new Promise(resolve => setTimeout(resolve, 100));
          
          // Используем простую навигацию, так как isNewUserInOnboarding уже установлен
          // и мы останемся в OnboardingStack
          navigation.navigate('Name' as never);
          return; // Выходим из функции, не вызывая onSuccess
        }
      } else {
        console.log('🔐 Existing user logged in successfully');
        // Сбрасываем флаг, так как это существующий пользователь
        setIsNewUserInOnboarding(false);
        setIsLoading(false);
        onSuccess?.();
      }
    } catch (error) {
      setIsLoading(false);

      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      console.error('Google Sign-In Error:', errorMessage, error);

      Alert.alert('Ошибка', errorMessage);
      onError?.(errorMessage);
    }
  }, [startSSOFlow, getToken, user, navigation, googleSignInApi, onSuccess, onError]);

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
