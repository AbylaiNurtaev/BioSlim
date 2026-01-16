import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useSSO, useAuth, useUser } from '@clerk/clerk-expo';
import { useNavigation } from '@react-navigation/native';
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

interface AppleSignInButtonProps {
  title?: string;
  onSuccess?: () => void;
  onError?: (message: string) => void;
}

const AppleSignInButton: React.FC<AppleSignInButtonProps> = ({
  onSuccess,
  onError,
  title = 'Войти с Apple ID',
}) => {
  const navigation = useNavigation();
  const { t, language } = useLanguage();
  const { startSSOFlow } = useSSO();
  const { getToken } = useAuth();
  const { user } = useUser();
  const { 
    appleSignIn: appleSignInApi, 
    setIsNewUserInOnboarding,
    checkEmailByApple,
    saveAuthToken,
    loadUserProfile,
    registerDeviceNotifications,
    userData,
  } = useOnboarding() as any;
  const [isLoading, setIsLoading] = useState(false);

  useWarmUpBrowser();

  const handlePress = useCallback(async () => {
    if (Platform.OS !== 'ios') {
      Alert.alert('Недоступно', 'Вход с Apple доступен только на iOS-устройствах.');
      return;
    }

    setIsLoading(true);

    try {
      // НЕ устанавливаем флаг здесь - сначала проверим ответ от бэкенда
      // и только потом решим, нужен ли пользователю онбординг

      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_apple',
        redirectUrl: AuthSession.makeRedirectUri(),
      });

      if (!createdSessionId) {
        setIsLoading(false);
        return;
      }

      await setActive({ session: createdSessionId });

      const clerkSessionToken = await getToken({ skipCache: true });
      if (!clerkSessionToken || typeof clerkSessionToken !== 'string' || !clerkSessionToken.includes('.')) {
        throw new Error('Не удалось получить валидный токен от Clerk (Apple). Попробуйте ещё раз.');
      }

      let userId: string | undefined;
      try {
        const parts = clerkSessionToken.split('.');
        if (parts.length === 3) {
          const base64Payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
          const padded = base64Payload + '='.repeat((4 - base64Payload.length % 4) % 4);
          const decoded =
            typeof atob !== 'undefined'
              ? atob(padded)
              : Buffer.from(padded, 'base64').toString('binary');
          const payload = JSON.parse(decoded);
          userId = payload.sub || payload.user_id || payload.userId;
        }
      } catch (e) {
        console.warn('Failed to decode Clerk token for Apple:', e);
      }

      if (!userId && user?.id) {
        userId = user.id;
      }

      const response = await appleSignInApi({
        idToken: clerkSessionToken,
        isClerkToken: true,
        userId,
      });

      if (!response?.success) {
        throw new Error(response?.error || 'Ошибка входа/регистрации через Apple');
      }

      const data = response.data || {};
      const action = data.action;
      const shouldRedirectToRegistration = data.shouldRedirectToRegistration === true;
      const isNewUser =
        data.isNewUser === true || data.isNewUser === 'true' || data.requiresOnboarding === true;
      const accountExists = data.accountExists === true;
      // Бэкенд возвращает idToken (Clerk session token), а не access_token/onboardingToken
      const onboardingToken = data.access_token || data.onboardingToken || data.idToken;
      const provider = data.profile?.provider || 'apple';

      // ПРИОРИТЕТ 1: Обработка конфликта аккаунтов
      if (accountExists || action === 'account_conflict') {
        console.log('⚠️ Account conflict detected (Apple) - showing resolution dialog');
        setIsLoading(false);
        
        // Показываем диалог для разрешения конфликта
        Alert.alert(
          String(t('auth.accountExistsTitle')),
          String(t('auth.accountExistsMessage')),
          [
            {
              text: String(t('auth.useExistingAccount')),
              style: 'default',
              onPress: async () => {
                console.log('✅ User chose to use existing account (Apple)');
                setIsLoading(true);
                try {
                  const conflictResponse = await apiService.resolveAccountConflict({
                    idToken: data.idToken || clerkSessionToken,
                    isClerkToken: true,
                    userId: data.userId,
                    useExisting: true,
                  });
                  
                  if (conflictResponse.success && conflictResponse.data) {
                    await saveAuthToken(conflictResponse.data.access_token, conflictResponse.data.user);
                    await loadUserProfile(conflictResponse.data.access_token);
                    await registerDeviceNotifications(null, conflictResponse.data.access_token);
                    setIsNewUserInOnboarding(false);
                    console.log('✅ Account conflict resolved - using existing account (Apple)');
                    setIsLoading(false);
                    onSuccess?.();
                  } else {
                    setIsLoading(false);
                    Alert.alert(String(t('auth.errorLogin')), conflictResponse.error || '');
                  }
                } catch (error) {
                  console.error('Account conflict resolution error (Apple):', error);
                  setIsLoading(false);
                  Alert.alert(String(t('auth.errorLogin')), '');
                }
              },
            },
            {
              text: String(t('auth.replaceWithNewData')),
              style: 'destructive',
              onPress: async () => {
                console.log('✅ User chose to replace with new data (Apple)');
                setIsLoading(true);
                try {
                  // Проверяем, есть ли уже данные опроса
                  const hasCompletedOnboarding = userData?.name && 
                    userData?.height && 
                    userData?.weight && 
                    userData?.goal && 
                    userData?.dietType;
                  
                  console.log('🔍 Checking if onboarding data exists (Apple):', {
                    hasCompletedOnboarding,
                    hasName: !!userData?.name,
                    hasHeight: !!userData?.height,
                    hasWeight: !!userData?.weight,
                    hasGoal: !!userData?.goal,
                    hasDietType: !!userData?.dietType,
                  });
                  
                  if (hasCompletedOnboarding) {
                    // Данные опроса уже есть - сразу отправляем запрос на замену
                    console.log('✅ Onboarding data exists → sending replace request immediately (Apple)');
                    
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
                      dietType: userData.dietType,
                      weightFluctuation: userData.weightFluctuation,
                      useManualCalories: userData.useManualCalories || false,
                      manualDailyCalories: userData.manualDailyCalories || undefined,
                    };
                    
                    // ПРИНУДИТЕЛЬНО добавляем goalDays, goalStartDate, goalEndDate
                    if (goalDaysValue !== undefined && goalDaysValue !== null) {
                      onboardingData.goalDays = goalDaysValue;
                    }
                    if (goalStartDate) {
                      onboardingData.goalStartDate = goalStartDate;
                    }
                    if (goalEndDate) {
                      onboardingData.goalEndDate = goalEndDate;
                    }
                    
                    // Удаляем пустые поля (но НЕ удаляем goalDays, goalStartDate, goalEndDate)
                    Object.keys(onboardingData).forEach(key => {
                      if (key === 'useManualCalories') {
                        return;
                      }
                      if (key === 'manualDailyCalories' && onboardingData.useManualCalories) {
                        return;
                      }
                      // НЕ удаляем goalDays, goalStartDate, goalEndDate
                      if (key === 'goalDays' || key === 'goalStartDate' || key === 'goalEndDate') {
                        return;
                      }
                      if (!onboardingData[key] && onboardingData[key] !== 0 && onboardingData[key] !== false) {
                        delete onboardingData[key];
                      }
                    });
                    
                    if (!onboardingData.useManualCalories && onboardingData.manualDailyCalories) {
                      delete onboardingData.manualDailyCalories;
                    }
                    
                    // Отправляем запрос на замену данных
                    const conflictResponse = await apiService.resolveAccountConflict({
                      idToken: data.idToken || clerkSessionToken,
                      isClerkToken: true,
                      userId: data.userId,
                      useExisting: false,
                      onboardingData: onboardingData,
                    });
                    
                    if (conflictResponse.success && conflictResponse.data) {
                      await saveAuthToken(conflictResponse.data.access_token, conflictResponse.data.user);
                      await loadUserProfile(conflictResponse.data.access_token);
                      await registerDeviceNotifications(null, conflictResponse.data.access_token);
                      setIsNewUserInOnboarding(false);
                      console.log('✅ Account conflict resolved - replaced with new data (Apple)');
                      setIsLoading(false);
                      onSuccess?.();
                    } else {
                      setIsLoading(false);
                      Alert.alert(String(t('auth.errorReplace')), conflictResponse.error || '');
                    }
                  } else {
                    // Данных опроса нет - сохраняем данные и отправляем на опрос
                    console.log('📝 No onboarding data → saving auth data and navigating to onboarding (Apple)');
                    const userEmail = data.newProfile?.email || data.existingProfile?.email || user?.emailAddresses?.[0]?.emailAddress || user?.primaryEmailAddress?.emailAddress;
                    
                    if (userEmail && checkEmailByApple) {
                      const userName = data.newProfile?.displayName || 
                        `${data.newProfile?.firstName || ''} ${data.newProfile?.lastName || ''}`.trim() ||
                        data.existingProfile?.name || '';
                      
                      await checkEmailByApple(data.idToken || clerkSessionToken, userEmail, {
                        name: userName,
                        userId: data.userId,
                        onboardingToken: data.idToken,
                        provider: 'apple',
                      });
                      
                      // Устанавливаем флаг и перенаправляем на опрос
                      setIsNewUserInOnboarding(true);
                      setIsLoading(false);
                      setTimeout(() => {
                        try {
                          navigation.navigate('Name' as never);
                        } catch (e) {
                          try {
                            navigation.reset({
                              index: 0,
                              routes: [{ name: 'Name' }],
                            } as any);
                          } catch {}
                        }
                      }, 100);
                    } else {
                      setIsLoading(false);
                      Alert.alert(String(t('auth.errorReplace')), '');
                    }
                  }
                } catch (error) {
                  console.error('Account conflict resolution error (Apple):', error);
                  setIsLoading(false);
                  Alert.alert(String(t('auth.errorReplace')), '');
                }
              },
            },
          ],
          { cancelable: false }
        );
        return;
      }

      // Проверяем action и shouldRedirectToRegistration
      if (shouldRedirectToRegistration || action === 'needs_registration') {
        console.log('📝 User needs registration → checking if onboarding data exists');
        
        // ВАЖНО: Проверяем, заполнены ли данные онбординга (пользователь уже прошел опрос)
        const hasCompletedOnboarding = userData?.name && 
          userData?.height && 
          userData?.weight && 
          userData?.goal && 
          userData?.dietType;
        
        console.log('📋 Onboarding data check:', {
          hasCompletedOnboarding,
          hasName: !!userData?.name,
          hasHeight: !!userData?.height,
          hasWeight: !!userData?.weight,
          hasGoal: !!userData?.goal,
          hasDietType: !!userData?.dietType,
        });
        
        if (hasCompletedOnboarding) {
          // Пользователь уже прошел опрос - сразу завершаем регистрацию с этими данными
          console.log('✅ Onboarding already completed → registering immediately without redirect (Apple)');
          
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
            dietType: userData.dietType,
            weightFluctuation: userData.weightFluctuation,
            useManualCalories: userData.useManualCalories || false,
            manualDailyCalories: userData.manualDailyCalories || undefined,
          };
          
          // ПРИНУДИТЕЛЬНО добавляем goalDays, goalStartDate, goalEndDate
          if (goalDaysValue !== undefined && goalDaysValue !== null) {
            onboardingData.goalDays = goalDaysValue;
          }
          if (goalStartDate) {
            onboardingData.goalStartDate = goalStartDate;
          }
          if (goalEndDate) {
            onboardingData.goalEndDate = goalEndDate;
          }
          
          // Удаляем пустые поля (но НЕ удаляем goalDays, goalStartDate, goalEndDate)
          Object.keys(onboardingData).forEach(key => {
            if (key === 'useManualCalories') {
              return;
            }
            if (key === 'manualDailyCalories' && onboardingData.useManualCalories) {
              return;
            }
            // НЕ удаляем goalDays, goalStartDate, goalEndDate
            if (key === 'goalDays' || key === 'goalStartDate' || key === 'goalEndDate') {
              return;
            }
            if (!onboardingData[key] && onboardingData[key] !== 0 && onboardingData[key] !== false) {
              delete onboardingData[key];
            }
          });
          
          if (!onboardingData.useManualCalories && onboardingData.manualDailyCalories) {
            delete onboardingData.manualDailyCalories;
          }
          
          // Получаем токен из ответа
          const completeOnboardingToken = data.access_token || data.idToken || onboardingToken || clerkSessionToken;
          const userId = data.userId || user?.id;
          
          if (!completeOnboardingToken) {
            throw new Error('Не получен токен для завершения регистрации');
          }
          
          console.log('🚨 AppleSignInButton - onboardingData:', JSON.stringify(onboardingData, null, 2));
          console.log('🚨 AppleSignInButton - goalDays/goalStartDate/goalEndDate:', {
            goalDays: onboardingData.goalDays,
            goalStartDate: onboardingData.goalStartDate,
            goalEndDate: onboardingData.goalEndDate
          });
          
          // Сразу вызываем completeOnboarding с НОВЫМ форматом
          console.log('📝 Completing onboarding with existing data (Apple)...');
          const completeResponse = await apiService.completeOnboarding({
            idToken: completeOnboardingToken,
            isClerkToken: true,
            userId: userId,
            onboardingData: onboardingData
          });
          
          if (completeResponse.success && completeResponse.data) {
            // Сохраняем токен и данные пользователя
            await saveAuthToken(completeResponse.data.access_token, completeResponse.data.user);
            await loadUserProfile(completeResponse.data.access_token);
            
            // Регистрация уведомлений
            try {
              if (registerDeviceNotifications) {
                await registerDeviceNotifications(language);
              }
            } catch (notificationError) {
              console.warn('⚠️ Failed to register device notifications (non-critical):', notificationError);
            }
            
            console.log('✅ Registration completed → navigating to Main (Apple)');
            setIsNewUserInOnboarding(false);
            setIsLoading(false);
            onSuccess?.();
            return;
          } else {
            throw new Error(completeResponse.error || 'Ошибка завершения регистрации');
          }
        }
        
        // Пользователь еще не прошел опрос - сохраняем данные и отправляем на опрос
        console.log('📝 Onboarding not completed → saving Apple auth data and redirecting to onboarding');
        
        // Получаем email от Clerk user или из ответа бэкенда
        let userEmail = '';
        if (data.profile?.email) {
          userEmail = data.profile.email;
        } else if (user?.emailAddresses && user.emailAddresses.length > 0) {
          userEmail = user.emailAddresses[0].emailAddress;
        } else if (user?.primaryEmailAddress) {
          userEmail = user.primaryEmailAddress.emailAddress;
        } else if (data.user?.email) {
          userEmail = data.user.email;
        }
        
        // Сохраняем данные Apple для последующей регистрации после опроса
        if (userEmail && checkEmailByApple) {
          // Безопасно получаем имя из разных источников
          let userName = '';
          if (data.profile?.displayName) {
            userName = data.profile.displayName;
          } else if (data.profile?.firstName || data.profile?.lastName) {
            userName = `${data.profile.firstName || ''} ${data.profile.lastName || ''}`.trim();
          } else if (user) {
            const firstName = user.firstName || '';
            const lastName = user.lastName || '';
            userName = `${firstName} ${lastName}`.trim();
          }
          if (!userName && data.user?.name) {
            userName = data.user.name;
          }
          
          console.log('📝 Calling checkEmailByApple with:', {
            hasEmail: !!userEmail,
            hasToken: !!clerkSessionToken,
            hasOnboardingToken: !!onboardingToken,
            userId: userId,
          });
          
          // Сохраняем токен, email и userId для последующей регистрации
          // Бэкенд возвращает idToken (Clerk session token), используем его как onboardingToken
          const idTokenFromResponse = data.idToken || onboardingToken;
          console.log('📝 Saving Apple data with token:', {
            hasOnboardingToken: !!onboardingToken,
            hasIdToken: !!data.idToken,
            hasClerkToken: !!clerkSessionToken,
            provider: provider,
            userId: userId || data.userId,
          });
          
          await checkEmailByApple(idTokenFromResponse || clerkSessionToken, userEmail, {
            name: userName,
            userId: userId || data.userId, // Используем userId из ответа если есть
            onboardingToken: idTokenFromResponse, // Используем idToken из ответа как onboardingToken
            provider: provider, // Передаем провайдера из ответа
          });
          
          console.log('✅ checkEmailByApple completed');
        } else {
          console.warn('⚠️ Cannot save Apple auth data:', {
            hasEmail: !!userEmail,
            hasCheckEmailByApple: !!checkEmailByApple,
          });
        }
        
        // Устанавливаем флаг и перенаправляем на опрос
        setIsNewUserInOnboarding(true);
        setIsLoading(false);
        // Используем setTimeout, чтобы дать App.js время переключить стек
        setTimeout(() => {
          try {
            navigation.navigate('Name' as never);
          } catch (e) {
            // Если не получилось навигировать, пробуем через reset
            try {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Name' }],
              } as any);
            } catch {
              // Если и это не работает, просто остаёмся в OnboardingStack
              // Пользователь увидит WelcomeScreen и сможет начать регистрацию
            }
          }
        }, 100);
        return;
      }

      // Если action === 'registered' или 'logged_in' - пользователь успешно авторизован
      if (action === 'registered' || action === 'logged_in') {
        setIsNewUserInOnboarding(false);
        setIsLoading(false);
        // Даём время App.js переключить стек на AuthenticatedStack
        setTimeout(() => {
          onSuccess?.();
        }, 100);
        return;
      }

      // Fallback на старую логику для обратной совместимости
      if (isNewUser) {
        setIsLoading(false);
        // Используем setTimeout, чтобы дать App.js время переключить стек
        setTimeout(() => {
          try {
            navigation.navigate('Name' as never);
          } catch (e) {
            try {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Name' }],
              } as any);
            } catch {
              // Если не получилось, остаёмся в OnboardingStack
            }
          }
        }, 100);
        return;
      }

      // Существующий пользователь
      setIsNewUserInOnboarding(false);
      setIsLoading(false);
      setTimeout(() => {
        onSuccess?.();
      }, 100);
    } catch (error: any) {
      setIsLoading(false);
      const message = error?.message ? String(error.message) : 'Неизвестная ошибка входа через Apple';
      console.error('Apple Sign-In Error:', message, error);

      if (message.toLowerCase().includes('already') || message.toLowerCase().includes('уже')) {
        Alert.alert(
          'У вас уже есть аккаунт',
          'Вы можете войти в существующий аккаунт или продолжить с текущими данными.',
          [
            {
              text: 'Войти в старый аккаунт',
              onPress: () => {
                try {
                  navigation.navigate('Login' as never);
                } catch {}
              },
            },
            {
              text: 'Продолжить с текущими данными',
              onPress: () => onSuccess?.(),
              style: 'default',
            },
          ],
          { cancelable: true }
        );
        return;
      }

      Alert.alert('Ошибка', message);
      onError?.(message);
    }
  }, [
    startSSOFlow,
    getToken,
    user,
    appleSignInApi,
    setIsNewUserInOnboarding,
    navigation,
    onSuccess,
    onError,
  ]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#FFFFFF" />
        <Text style={styles.loadingText}>{title}</Text>
      </View>
    );
  }

  return (
    <SocialButton
      title={title}
      icon={require('../../assets/icons/apple.png')}
      onPress={handlePress}
      variant="apple"
    />
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    height: 60,
    borderRadius: 30,
    backgroundColor: '#000000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  loadingText: {
    marginLeft: 12,
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default AppleSignInButton;