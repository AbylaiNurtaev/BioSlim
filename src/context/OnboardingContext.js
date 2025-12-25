import React, { createContext, useState, useContext, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform, Alert } from 'react-native';
import { apiService } from '../services/api';
import { areNotificationsSupported } from '../utils/notifications';
import {
  saveSecureToken,
  getSecureToken,
  removeSecureToken,
  saveSecureUser,
  getSecureUser,
  removeSecureUser,
  clearSecureStorage,
} from '../utils/secureStorage';

const OnboardingContext = createContext();

export const useOnboarding = () => {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding must be used within OnboardingProvider');
  }
  return context;
};

export const OnboardingProvider = ({ children }) => {
  const [userData, setUserData] = useState({
    // Данные авторизации
    phone: '',
    
    // Данные профиля
    name: '',
    gender: '',
    activityLevel: '', // Будет заполняться из workoutsPerWeek
    referralSource: '', // Будет заполняться из source
    height: '',
    weight: '',
    goal: '',
    targetWeight: '',
    speed: '',
    dietType: '', // Будет заполняться из diet
    weightFluctuation: '',
    useManualCalories: false,
    manualDailyCalories: '',
  });

  const [authToken, setAuthToken] = useState(null);
  const [userProfile, setUserProfile] = useState(null); // Полный профиль пользователя
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [googleAuthData, setGoogleAuthData] = useState(null); // Данные Google для регистрации после опроса
  const [isNewUserInOnboarding, setIsNewUserInOnboarding] = useState(false); // Флаг для новых пользователей в опросе

  const updateUserData = (field, value) => {
    setUserData(prev => ({ ...prev, [field]: value }));
  };

  const updateMultipleFields = (fields) => {
    setUserData(prev => ({ ...prev, ...fields }));
  };

  /**
   * Регистрация устройства для push-уведомлений на бэкенде
   * Отключено на Android в Expo Go из-за ограничений SDK 53+
   */
  const registerDeviceNotifications = async (userLanguage = null, tokenOverride = null) => {
    // Проверяем поддержку уведомлений (отключаем в Expo Go на Android)
    if (!areNotificationsSupported()) {
      console.log('Push notifications not supported on this platform/environment');
      return;
    }

    try {
      const tokenToUse = tokenOverride || authToken;
      if (!tokenToUse) {
        console.log('No auth token, skipping device registration');
        return;
      }

      // Запрашиваем разрешения
      let finalStatus;
      try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
      } catch (error) {
        console.warn('Failed to request notification permissions:', error);
        return;
      }

      if (finalStatus !== 'granted') {
        console.log('Notification permissions not granted, skipping device registration');
        return;
      }

      // Получаем push token (Expo)
      let expoToken;
      try {
        expoToken = (await Notifications.getExpoPushTokenAsync()).data;
      } catch (error) {
        console.warn('Failed to get Expo push token:', error);
        return;
      }

      // Платформа
      const platform =
        Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

      // Таймзона
      let timeZone = 'UTC';
      try {
        const opts = Intl.DateTimeFormat().resolvedOptions();
        if (opts.timeZone) timeZone = opts.timeZone;
      } catch (e) {
        console.log('Failed to resolve Intl timezone, using defaults', e);
      }

      // Локаль: используем язык приложения, выбранный пользователем
      // Это важно для правильной локализации уведомлений!
      let appLanguage = userLanguage || userData?.language;
      
      // Если язык не передан, пытаемся загрузить из AsyncStorage
      if (!appLanguage) {
        try {
          const savedLanguage = await AsyncStorage.getItem('app_language');
          if (savedLanguage && (savedLanguage === 'ru' || savedLanguage === 'en' || savedLanguage === 'kz')) {
            appLanguage = savedLanguage;
          }
        } catch (error) {
          console.warn('Failed to load saved language:', error);
        }
      }
      
      // По умолчанию - русский
      appLanguage = appLanguage || 'ru';
      
      let locale = 'ru-RU'; // По умолчанию
      
      // Конвертируем язык приложения в формат локали
      if (appLanguage === 'en') {
        locale = 'en-US';
      } else if (appLanguage === 'kz') {
        locale = 'kk-KZ'; // Казахский
      } else {
        locale = 'ru-RU';
      }
      
      console.log(`📱 Using language '${appLanguage}' (locale: ${locale}) for notifications`);

      const payload = {
        token: expoToken,
        platform,
        // provider можно не указывать, поле опционально
        locale,
        timeZone,
        breakfastTime: '09:00',
        lunchTime: '13:00',
        dinnerTime: '19:00',
        enableMealReminders: true, // Включаем напоминания о еде по умолчанию
      };

      console.log('📱 Registering device for notifications:', { 
        ...payload, 
        token: expoToken?.substring(0, 20) + '...' // Не логируем полный токен
      });
      const response = await apiService.registerDeviceAuthorization(tokenToUse, payload);
      if (response.success) {
        console.log('✅ Device registered for push notifications');
      } else {
        console.warn('❌ Device registration failed:', response.error);
      }
    } catch (error) {
      console.error('Device registration exception:', error);
    }
  };

  /**
   * Сохранение токена и данных пользователя в безопасном хранилище
   */
  const saveAuthToken = async (token, user = null) => {
    try {
      // Используем безопасное хранилище
      const saved = await saveSecureToken(token);
      if (saved) {
        setAuthToken(token);
      }
      
      if (user) {
        await saveSecureUser(user);
      }
    } catch (error) {
      console.error('Error saving token:', error);
    }
  };

  /**
   * Получение токена из безопасного хранилища
   */
  const loadAuthToken = async () => {
    try {
      const token = await getSecureToken();
      if (token) {
        setAuthToken(token);
      }
      return token;
    } catch (error) {
      console.error('Error loading token:', error);
      return null;
    }
  };

  /**
   * Загрузка профиля пользователя с сервера
   */
  const loadUserProfile = async (token = null) => {
    const tokenToUse = token || authToken;
    
    if (!tokenToUse) {
      console.log('No token available for profile loading');
      return { success: false, error: 'No token' };
    }

    setIsLoadingProfile(true);
    
    try {
      console.log('Loading user profile from API...');
      const response = await apiService.getProfile(tokenToUse);
      
      if (response.success && response.data && response.data.user) {
        const profile = response.data.user;
        console.log('Profile loaded successfully:', profile);
        
        // Сохраняем профиль в состояние
        setUserProfile(profile);
        
        // Кэшируем профиль в AsyncStorage
        await AsyncStorage.setItem('user_profile', JSON.stringify(profile));
        
        setIsLoadingProfile(false);
        return { success: true, data: profile };
      } else {
        console.error('Failed to load profile:', response.error);
        setIsLoadingProfile(false);
        return { success: false, error: response.error };
      }
    } catch (error) {
      console.error('Profile loading exception:', error);
      setIsLoadingProfile(false);
      return { success: false, error: error.message };
    }
  };

  /**
   * Загрузка профиля из кэша (AsyncStorage)
   * Использует useCallback для предотвращения бесконечных вызовов
   */
  const loadCachedProfile = useCallback(async () => {
    // Если профиль уже загружен, не загружаем снова
    if (userProfile) {
      return userProfile;
    }

    try {
      // Сначала пробуем загрузить из безопасного хранилища
      const secureUser = await getSecureUser();
      if (secureUser) {
        setUserProfile(secureUser);
        console.log('Loaded profile from secure storage');
        return secureUser;
      }

      // Fallback на обычный кэш
      const cachedProfile = await AsyncStorage.getItem('user_profile');
      if (cachedProfile) {
        const profile = JSON.parse(cachedProfile);
        setUserProfile(profile);
        console.log('Loaded profile from cache');
        return profile;
      }
      return null;
    } catch (error) {
      console.error('Error loading cached profile:', error);
      return null;
    }
  }, []); // Пустой массив зависимостей - функция не должна пересоздаваться

  /**
   * Обновление отдельных полей профиля (только локально)
   */
  const updateProfileField = async (field, value) => {
    if (!userProfile) return;
    
    const updatedProfile = { ...userProfile, [field]: value };
    setUserProfile(updatedProfile);
    
    // Обновляем кэш
    try {
      await AsyncStorage.setItem('user_profile', JSON.stringify(updatedProfile));
    } catch (error) {
      console.error('Error updating cached profile:', error);
    }
  };

  /**
   * Обновление профиля на сервере
   */
  const updateUserProfile = async (profileData) => {
    if (!authToken) {
      console.log('No token available for profile update');
      return { success: false, error: 'No token' };
    }

    try {
      console.log('Updating user profile on API...', profileData);
      const response = await apiService.updateProfile(authToken, profileData);
      
      if (response.success && response.data && response.data.user) {
        const updatedProfile = response.data.user;
        console.log('Profile updated successfully:', updatedProfile);
        
        // Обновляем профиль в состоянии
        setUserProfile(updatedProfile);
        
        // Обновляем кэш
        await AsyncStorage.setItem('user_profile', JSON.stringify(updatedProfile));
        try {
          await saveSecureUser(updatedProfile);
        } catch (e) {
          console.error('Failed to update secure user cache', e);
        }
        
        return { success: true, data: updatedProfile };
      } else {
        console.error('Failed to update profile:', response.error);
        return { success: false, error: response.error };
      }
    } catch (error) {
      console.error('Profile update exception:', error);
      return { success: false, error: error.message };
    }
  };

  /**
   * Удаление аккаунта пользователя
   */
  const deleteAccount = async () => {
    if (!authToken) {
      console.log('No token available for account deletion');
      return { success: false, error: 'No token' };
    }

    try {
      console.log('Deleting user account...');
      const response = await apiService.deleteAccount(authToken);
      
      if (response.success) {
        console.log('Account deleted successfully');
        
        // Очищаем все локальные данные
        await clearAuthToken();
        
        return { success: true, message: response.data?.message || 'Аккаунт успешно удален' };
      } else {
        console.error('Failed to delete account:', response.error);
        return { success: false, error: response.error };
      }
    } catch (error) {
      console.error('Account deletion exception:', error);
      return { success: false, error: error.message };
    }
  };

  /**
   * Удаление токена и данных пользователя (выход)
   */
  const clearAuthToken = async () => {
    try {
      await clearSecureStorage();
      await AsyncStorage.removeItem('user_profile'); // Кэш профиля (не чувствительные данные)
      setAuthToken(null);
      setUserProfile(null);
    } catch (error) {
      console.error('Error clearing token:', error);
    }
  };

  /**
   * Регистрация пользователя с полными данными профиля
   * @param {Object} directData - Данные для регистрации (если переданы, используются вместо userData)
   */
  const registerUser = async (directData = null) => {
    try {
      // Используем переданные данные или данные из контекста
      const dataToUse = directData || userData;
      
      console.log('registerUser called with data:', {
        phone: dataToUse.phone,
        name: dataToUse.name,
        source: directData ? 'direct' : 'context'
      });

      // Проверяем обязательные поля
      if (!dataToUse.phone || !dataToUse.name) {
        const missingFields = [];
        if (!dataToUse.phone) missingFields.push('phone');
        if (!dataToUse.name) missingFields.push('name');
        
        console.error('Missing required fields:', missingFields);
        return { 
          success: false, 
          error: `Не заполнены обязательные поля: ${missingFields.join(', ')}` 
        };
      }

      // Подготавливаем данные для отправки
      const registrationData = {
        phone: dataToUse.phone,
        name: dataToUse.name,
        gender: dataToUse.gender,
        activityLevel: dataToUse.activityLevel,
        referralSource: dataToUse.referralSource,
        height: dataToUse.height,
        weight: dataToUse.weight,
        goal: dataToUse.goal,
        targetWeight: dataToUse.targetWeight,
        age: dataToUse.age,
        speed: dataToUse.speed,
        dietType: dataToUse.dietType,
        weightFluctuation: dataToUse.weightFluctuation,
        useManualCalories: dataToUse.useManualCalories || false,
        manualDailyCalories: dataToUse.manualDailyCalories || undefined,
        // Добавляем данные о питании если они есть
        ...(dataToUse.dailyCalories && {
          dailyCalories: dataToUse.dailyCalories,
          dailyProteins: dataToUse.dailyProteins,
          dailyCarbs: dataToUse.dailyCarbs,
          dailyFats: dataToUse.dailyFats,
          dailyWaterMl: dataToUse.dailyWaterMl,
        }),
      };

      // Удаляем пустые поля (но сохраняем useManualCalories даже если false)
      Object.keys(registrationData).forEach(key => {
        if (key === 'useManualCalories') {
          // Сохраняем useManualCalories всегда
          return;
        }
        if (key === 'manualDailyCalories' && registrationData.useManualCalories) {
          // Сохраняем manualDailyCalories только если useManualCalories = true
          return;
        }
        if (!registrationData[key] && registrationData[key] !== 0 && registrationData[key] !== false) {
          delete registrationData[key];
        }
      });
      
      // Если useManualCalories = false, удаляем manualDailyCalories
      if (!registrationData.useManualCalories && registrationData.manualDailyCalories) {
        delete registrationData.manualDailyCalories;
      }

      console.log('Sending registration data:', registrationData);

      const response = await apiService.register(registrationData);

      console.log('API response:', response);

      if (!response) {
        console.error('Response is null or undefined');
        return { success: false, error: 'Не удалось получить ответ от сервера' };
      }

      if (response.success && response.data) {
        // Сохраняем токен и данные пользователя
        await saveAuthToken(response.data.access_token, response.data.user);
        
        // Загружаем полный профиль с сервера
        await loadUserProfile(response.data.access_token);

        // Регистрируем устройство для уведомлений
        await registerDeviceNotifications(null, response.data.access_token);
        
        // Очищаем сохраненные данные телефона/Google/Apple если они были
        setGoogleAuthData(null);
        // Сбрасываем флаг нового пользователя в опросе
        setIsNewUserInOnboarding(false);
        
        // Если использовали прямые данные, обновляем контекст
        if (directData) {
          updateMultipleFields(directData);
        }
        
        return { success: true, data: response.data };
      } else {
        return { success: false, error: response.error || 'Неизвестная ошибка сервера' };
      }
    } catch (error) {
      console.error('Registration exception:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка регистрации' 
      };
    }
  };

  /**
   * Вход пользователя
   */
  const loginUser = async (phone) => {
    try {
      const response = await apiService.login({ phone });

      if (response.success && response.data) {
        // Сохраняем токен и данные пользователя
        await saveAuthToken(response.data.access_token, response.data.user);
        
        // Загружаем полный профиль с сервера
        await loadUserProfile(response.data.access_token);

        // Регистрируем устройство для уведомлений
        await registerDeviceNotifications(null, response.data.access_token);
        
        // Обновляем данные пользователя
        updateMultipleFields({
          email: response.data.user.email,
          name: response.data.user.name,
        });
        
        return { success: true, data: response.data };
      } else {
        return { success: false, error: response.error };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message || 'Ошибка входа' };
    }
  };

  /**
   * Выход пользователя
   */
  const logoutUser = async () => {
    await clearAuthToken();
    // Сброс данных пользователя
    setUserData({
      phone: '',
      name: '',
      gender: '',
      activityLevel: '',
      referralSource: '',
      height: '',
      weight: '',
      goal: '',
      targetWeight: '',
      speed: '',
      dietType: '',
      weightFluctuation: '',
    });
    setUserProfile(null);
    // Очищаем кэш Google/Apple авторизации
    setGoogleAuthData(null);
    // Сбрасываем флаг нового пользователя в онбординге
    setIsNewUserInOnboarding(false);
  };

  /**
   * Сохранение данных Google для регистрации после опроса
   * @param {string} accessToken - Clerk session token (idToken)
   * @param {string} email - Email пользователя от Clerk
   * @param {object} userData - Дополнительные данные пользователя (name и т.д.)
   */
  const checkEmailByGoogle = async (accessToken, email, userData = {}) => {
    try {
      console.log('💾 Saving Google auth data for registration:', { 
        email, 
        hasToken: !!accessToken,
        userId: userData.userId,
        userIdType: typeof userData.userId,
        hasOnboardingToken: !!userData.onboardingToken,
        provider: userData.provider,
        fullUserData: JSON.stringify(userData, null, 2),
      });
      
      // ВАЖНО: Проверяем что userId передан
      if (!userData.userId) {
        console.error('❌ ERROR: userId is missing in userData!');
        console.log('🔍 Full userData received:', JSON.stringify(userData, null, 2));
      }
      
      // Сохраняем данные Google для последующей регистрации
      // ВАЖНО: Полностью перезаписываем данные, чтобы не смешивать с Apple данными
      // ВАЖНО: userId ОБЯЗАТЕЛЕН для Clerk токенов!
      const userIdToStore = userData.userId;
      
      if (!userIdToStore) {
        console.error('❌ CRITICAL ERROR: userId is missing in userData when saving Google auth data!');
        console.error('🔍 This will cause registration to fail!');
        console.error('🔍 userData received:', JSON.stringify(userData, null, 2));
      }
      
      setGoogleAuthData(prev => {
        const newData = {
          accessToken, // Clerk session token или idToken из ответа
        user: { email, ...userData },
        email, // Сохраняем email отдельно для удобства
          userId: userIdToStore, // Сохраняем userId - ВАЖНО для Clerk токенов! БЕЗ fallback на null
          provider: userData.provider || 'google', // Используем провайдера из userData или 'google' по умолчанию
          // Используем onboardingToken из userData (idToken из ответа бэкенда) или accessToken
          onboardingToken: userData.onboardingToken || accessToken,
        };
        console.log('💾 Google auth data saved:', {
          hasAccessToken: !!newData.accessToken,
          email: newData.email,
          userId: newData.userId,
          userIdType: typeof newData.userId,
          hasUserId: !!newData.userId, // ВАЖНО: проверяем что userId сохранен
          provider: newData.provider,
          hasOnboardingToken: !!newData.onboardingToken,
        });
        
        if (!newData.userId) {
          console.error('❌ WARNING: userId is missing in saved Google auth data!');
          console.error('🔍 This will cause registration to fail!');
        } else {
          console.log('✅ userId successfully saved:', newData.userId);
        }
        
        return newData;
      });
      
      // Устанавливаем флаг, что новый пользователь проходит опрос
      // Это нужно, чтобы приложение оставалось в OnboardingStack даже если isSignedIn = true
      setIsNewUserInOnboarding(true);
      
      // Обновляем данные пользователя из Google
      updateMultipleFields({
        name: userData.name || '',
        email: email,
      });
      
      console.log('✅ Google auth data saved successfully, isNewUserInOnboarding = true');
      return { success: true };
    } catch (error) {
      console.error('Error saving Google auth data:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка сохранения данных Google' 
      };
    }
  };

  /**
   * Сохранение данных Apple для регистрации после опроса
   * @param {string} accessToken - Clerk session token (idToken)
   * @param {string} email - Email пользователя от Clerk
   * @param {object} userData - Дополнительные данные пользователя (name и т.д.)
   */
  const checkEmailByApple = async (accessToken, email, userData = {}) => {
    try {
      console.log('💾 Saving Apple auth data for registration:', { 
        email, 
        hasToken: !!accessToken,
        hasOnboardingToken: !!userData.onboardingToken,
        userId: userData.userId,
      });
      
      // Сохраняем данные Apple для последующей регистрации
      // ВАЖНО: Полностью перезаписываем данные, чтобы не смешивать с Google данными
      setGoogleAuthData(prev => {
        const newData = {
          accessToken, // Clerk session token или idToken из ответа
          user: { email, ...userData },
          email, // Сохраняем email отдельно для удобства
          userId: userData.userId, // Сохраняем userId если он есть
          provider: userData.provider || 'apple', // Используем провайдера из userData или 'apple' по умолчанию
          // Используем onboardingToken из userData (idToken из ответа бэкенда) или accessToken
          onboardingToken: userData.onboardingToken || accessToken,
        };
        console.log('💾 Apple auth data saved:', { 
          hasAccessToken: !!newData.accessToken, 
          email: newData.email, 
          userId: newData.userId,
          provider: newData.provider,
          hasOnboardingToken: !!newData.onboardingToken,
          prevProvider: prev?.provider,
        });
        return newData;
      });
      
      // Устанавливаем флаг, что новый пользователь проходит опрос
      // Это нужно, чтобы приложение оставалось в OnboardingStack даже если isSignedIn = true
      setIsNewUserInOnboarding(true);
      
      // Обновляем данные пользователя из Apple
      updateMultipleFields({
        name: userData.name || '',
        email: email,
      });
      
      console.log('✅ Apple auth data saved successfully, isNewUserInOnboarding = true');
      return { success: true };
    } catch (error) {
      console.error('Error saving Apple auth data:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка сохранения данных Apple' 
      };
    }
  };

  /**
   * Сохранение номера телефона для регистрации после опроса
   * @param {string} phone - Номер телефона пользователя
   */
  const checkEmailByPhone = async (phone) => {
    try {
      console.log('💾 Saving phone auth data for registration:', { phone });
      
      // Сохраняем номер телефона для последующей регистрации
      setGoogleAuthData(prev => ({
        ...prev,
        phone, // Номер телефона
        provider: 'phone', // Флаг провайдера
      }));
      
      // Устанавливаем флаг, что новый пользователь проходит опрос
      setIsNewUserInOnboarding(true);
      
      console.log('✅ Phone auth data saved successfully, isNewUserInOnboarding = true');
      return { success: true };
    } catch (error) {
      console.error('Error saving phone auth data:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка сохранения данных телефона' 
      };
    }
  };

  /**
   * Вход через Google
   * @param {object} payload - объект с idToken (Google ID Token или Clerk session token) и опционально onboardingData
   */
  const googleSignIn = async (payload) => {
    try {
      console.log('Google Sign In with idToken...');
      
      const response = await apiService.googleSignIn(payload);

      console.log('Google Sign In response:', response);

      if (!response) {
        console.error('Response is null or undefined');
        return { success: false, error: 'Не удалось получить ответ от сервера' };
      }

      if (response.success && response.data) {
        const { isNewUser, requiresOnboarding, access_token, idToken, accountExists, action } = response.data;
        
        // ПРИОРИТЕТ 1: Проверяем конфликт аккаунтов ДО всех остальных проверок
        if (accountExists === true || action === 'account_conflict') {
          console.log('⚠️ Account conflict detected in googleSignIn - returning conflict data');
          // Возвращаем данные о конфликте, чтобы GoogleSignInButton мог обработать диалог
          return { success: true, data: response.data, accountExists: true };
        }
        
        // Бэкенд возвращает idToken (Clerk session token), используем его как onboardingToken
        const onboardingToken = access_token || idToken;
        
        // Если это новый пользователь, сохраняем токен для последующего завершения onboarding
        // Но НЕ загружаем профиль и НЕ переключаемся на главный экран
        if (isNewUser === true || isNewUser === 'true' || requiresOnboarding === true) {
          console.log('🆕 New user detected in googleSignIn - saving token for onboarding completion');
          
          // ВАЖНО: Устанавливаем флаг ДО сохранения токена, чтобы предотвратить переключение стека
          setIsNewUserInOnboarding(true);
          
          // Сохраняем токен во временное хранилище для использования при завершении опроса
          // НЕ сохраняем в authToken, чтобы не переключать навигацию
          if (onboardingToken) {
            // Сохраняем токен в googleAuthData для использования при завершении опроса
            setGoogleAuthData(prev => {
              const newData = {
                ...prev, // Сохраняем предыдущие данные (если есть)
                onboardingToken: onboardingToken, // Используем idToken из ответа
                provider: response.data.profile?.provider || 'google', // Флаг провайдера из ответа
              };
              console.log('💾 Saved onboarding token for later use (Google):', {
                hasOnboardingToken: !!newData.onboardingToken,
                provider: newData.provider,
              });
              return newData;
            });
          }
          
          // НЕ загружаем профиль, НЕ переключаем навигацию
          // Просто возвращаем данные с флагом isNewUser
          return { success: true, data: response.data, isNewUser: true };
        }
        
        // Если это существующий пользователь - сохраняем токен и загружаем профиль
        console.log('🔐 Existing user - saving token and loading profile');
        
        // Безопасно получаем данные пользователя
        const userData = response.data.user || response.data.profile || {};
        
        // Сохраняем токен и данные пользователя
        if (response.data.access_token) {
          await saveAuthToken(response.data.access_token, userData);
        }
        
        // Загружаем полный профиль с сервера
        if (response.data.access_token) {
        await loadUserProfile(response.data.access_token);
        }

        // Регистрируем устройство для уведомлений
        if (response.data.access_token) {
          await registerDeviceNotifications(null, response.data.access_token);
        } else {
          await registerDeviceNotifications();
        }
        
        // Обновляем данные пользователя (если есть)
        if (userData.email || userData.name) {
        updateMultipleFields({
            email: userData.email,
            name: userData.name,
        });
        }
        
        // Очищаем сохраненные данные Google
        setGoogleAuthData(null);
        
        return { success: true, data: response.data, isNewUser: false };
      } else {
        return { success: false, error: response.error || 'Ошибка входа через Google' };
      }
    } catch (error) {
      console.error('Google Sign In exception:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка входа через Google' 
      };
    }
  };

  /**
   * Вход через Apple (Clerk session token, mobile)
   * Логика идентична Google, но обращается к appleSignIn на бэкенде
   */
  const appleSignIn = async (payload) => {
    try {
      console.log('Apple Sign In with idToken...');
      
      const response = await apiService.appleSignIn(payload);

      console.log('Apple Sign In response:', response);

      if (!response) {
        console.error('Response is null or undefined');
        return { success: false, error: 'Не удалось получить ответ от сервера' };
      }

      if (response.success && response.data) {
        const { isNewUser, requiresOnboarding, access_token, idToken, accountExists, action } = response.data;
        
        // ПРИОРИТЕТ 1: Проверяем конфликт аккаунтов ДО всех остальных проверок
        if (accountExists === true || action === 'account_conflict') {
          console.log('⚠️ Account conflict detected in appleSignIn - returning conflict data');
          // Возвращаем данные о конфликте, чтобы AppleSignInButton мог обработать диалог
          return { success: true, data: response.data, accountExists: true };
        }
        
        // Бэкенд возвращает idToken (Clerk session token), используем его как onboardingToken
        const onboardingToken = access_token || idToken;
        
        if (isNewUser === true || isNewUser === 'true' || requiresOnboarding === true) {
          console.log('🆕 New user detected in appleSignIn - saving token for onboarding completion');
          setIsNewUserInOnboarding(true);
          if (onboardingToken) {
            // ВАЖНО: Сохраняем только onboardingToken и provider, остальные данные будут сохранены в checkEmailByApple
            setGoogleAuthData(prev => {
              const newData = {
                ...prev, // Сохраняем предыдущие данные (если есть)
                onboardingToken: onboardingToken, // Используем idToken из ответа
                provider: response.data.profile?.provider || 'apple', // Флаг провайдера из ответа
              };
              console.log('💾 Saved onboarding token for later use (Apple):', {
                hasOnboardingToken: !!newData.onboardingToken,
                provider: newData.provider,
                hasPrevData: !!prev,
              });
              return newData;
            });
          }
          return { success: true, data: response.data, isNewUser: true };
        }

        console.log('🔐 Existing user (Apple) - saving token and loading profile');
        
        // Безопасно получаем данные пользователя
        const userData = response.data.user || response.data.profile || {};
        
        if (response.data.access_token) {
          await saveAuthToken(response.data.access_token, userData);
        }
        if (response.data.access_token) {
          await loadUserProfile(response.data.access_token);
        }
        await registerDeviceNotifications();
        
        // Обновляем данные пользователя (если есть)
        if (userData.email || userData.name) {
          updateMultipleFields({
            email: userData.email,
            name: userData.name,
          });
        }
        
        setGoogleAuthData(null);
        return { success: true, data: response.data, isNewUser: false };
      } else {
        return { success: false, error: response.error || 'Ошибка входа через Apple' };
      }
    } catch (error) {
      console.error('Apple Sign In exception:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка входа через Apple' 
      };
    }
  };

  /**
   * Регистрация через Google после прохождения опроса
   */
  const registerWithGoogle = async (nutrition = null) => {
    if (!googleAuthData) {
      return { success: false, error: 'Данные Google не найдены' };
    }

    try {
      console.log('📝 Completing onboarding with saved token...');
      
      // Подготавливаем данные опроса
      const onboardingData = {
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
        age: userData.age,
        useManualCalories: userData.useManualCalories || false,
        manualDailyCalories: userData.manualDailyCalories || undefined,
        // Добавляем данные о питании если они есть
        ...(nutrition && {
          dailyCalories: nutrition.dailyCalories,
          dailyProteins: nutrition.dailyProteins,
          dailyCarbs: nutrition.dailyCarbs,
          dailyFats: nutrition.dailyFats,
          dailyWaterMl: nutrition.dailyWaterMl,
        }),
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

      // Используем сохраненный idToken (onboardingToken) для завершения onboarding
      const idToken = googleAuthData.onboardingToken || googleAuthData.accessToken;
      
      if (idToken) {
        console.log('✅ Using saved idToken to complete registration');
        console.log('🔍 Google auth data:', {
          hasIdToken: !!idToken,
          userId: googleAuthData.userId,
          provider: googleAuthData.provider,
          email: googleAuthData.email,
        });
        
        // Используем новый эндпоинт для завершения onboarding с правильным форматом
        const payload = {
          idToken: idToken,
          isClerkToken: true, // Для Google и Apple это Clerk токен
          onboardingData: onboardingData,
        };
        
        // ВАЖНО: userId обязателен для Clerk токенов, проверяем что он есть
        // Пробуем получить userId из разных источников
        const userIdToUse = googleAuthData.userId || googleAuthData.user?.userId || googleAuthData.user?.clerkId;
        
        if (userIdToUse) {
          payload.userId = userIdToUse;
          console.log('✅ userId found:', userIdToUse);
        } else {
          console.error('❌ userId NOT found in googleAuthData! This will cause an error.');
          console.log('🔍 Full googleAuthData:', JSON.stringify(googleAuthData, null, 2));
          // Не продолжаем без userId, так как бэкенд требует его
          return { 
            success: false, 
            error: 'userId не найден в сохраненных данных. Пожалуйста, попробуйте войти снова.' 
          };
        }
        
        console.log('📝 Sending complete-onboarding request:', {
          hasIdToken: !!payload.idToken,
          isClerkToken: payload.isClerkToken,
          hasUserId: !!payload.userId,
          userId: payload.userId,
          onboardingDataKeys: Object.keys(payload.onboardingData),
        });
        
        const response = await apiService.completeOnboarding(payload);

        // Проверяем, есть ли конфликт аккаунтов
        if (response.data?.accountExists === true) {
          console.log('⚠️ Account conflict detected - showing resolution dialog');
          
          // Показываем диалог для разрешения конфликта
          return new Promise((resolve) => {
            Alert.alert(
              String(t('auth.accountExistsTitle')),
              String(t('auth.accountExistsMessage')),
              [
                {
                  text: String(t('auth.useExistingAccount')),
                  style: 'default',
                  onPress: async () => {
                    console.log('✅ User chose to use existing account');
                    const conflictResponse = await apiService.resolveAccountConflict({
                      idToken: idToken,
                      isClerkToken: true,
                      userId: userIdToUse,
                      useExisting: true,
                    });
                    
                    if (conflictResponse.success && conflictResponse.data) {
                      await saveAuthToken(conflictResponse.data.access_token, conflictResponse.data.user);
                      await loadUserProfile(conflictResponse.data.access_token);
                      await registerDeviceNotifications(null, conflictResponse.data.access_token);
                      setGoogleAuthData(null);
                      setIsNewUserInOnboarding(false);
                      console.log('✅ Account conflict resolved - using existing account');
                      resolve({ success: true, data: conflictResponse.data });
                    } else {
                      resolve({ success: false, error: conflictResponse.error || String(t('auth.errorLogin')) });
                    }
                  },
                },
                {
                  text: String(t('auth.replaceWithNewData')),
                  style: 'destructive',
                  onPress: async () => {
                    console.log('✅ User chose to replace with new data');
                    const conflictResponse = await apiService.resolveAccountConflict({
                      idToken: idToken,
                      isClerkToken: true,
                      userId: userIdToUse,
                      useExisting: false,
                      onboardingData: onboardingData,
                    });
                    
                    if (conflictResponse.success && conflictResponse.data) {
                      await saveAuthToken(conflictResponse.data.access_token, conflictResponse.data.user);
                      await loadUserProfile(conflictResponse.data.access_token);
                      await registerDeviceNotifications(null, conflictResponse.data.access_token);
                      setGoogleAuthData(null);
                      setIsNewUserInOnboarding(false);
                      console.log('✅ Account conflict resolved - replaced with new data');
                      resolve({ success: true, data: conflictResponse.data });
                    } else {
                      resolve({ success: false, error: conflictResponse.error || String(t('auth.errorReplace')) });
                    }
                  },
                },
              ],
              { cancelable: false }
            );
          });
        }

        if (response.success && response.data) {
          // Сохраняем новый токен и данные пользователя
          await saveAuthToken(response.data.access_token, response.data.user);
          
          // Загружаем полный профиль с сервера
          await loadUserProfile(response.data.access_token);

          // Регистрируем устройство для уведомлений
          await registerDeviceNotifications();
          
          // Очищаем сохраненные данные Google
          setGoogleAuthData(null);
          // Сбрасываем флаг нового пользователя в опросе
          setIsNewUserInOnboarding(false);
          
          console.log('✅ Onboarding completed successfully');
          return { success: true, data: response.data };
        } else {
          return { success: false, error: response.error || 'Ошибка завершения onboarding' };
        }
      } else {
        // Fallback: если токена нет, используем старый метод (для обратной совместимости)
        console.log('⚠️ No onboarding token found, using fallback method');
        
        const payload = {
          idToken: googleAuthData.accessToken,
          isClerkToken: true,
          onboardingData: onboardingData,
        };
        
        if (googleAuthData.userId) {
          payload.userId = googleAuthData.userId;
        }
        
        const response = await apiService.googleSignIn(payload);

        if (response.success && response.data) {
          await saveAuthToken(response.data.access_token, response.data.user);
          await loadUserProfile(response.data.access_token);
          await registerDeviceNotifications();
          setGoogleAuthData(null);
          setIsNewUserInOnboarding(false);
          return { success: true, data: response.data };
        } else {
          return { success: false, error: response.error || 'Ошибка регистрации через Google' };
        }
      }
    } catch (error) {
      console.error('Google Registration exception:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка регистрации через Google' 
      };
    }
  };

  /**
   * Регистрация через Apple после прохождения опроса
   */
  const registerWithApple = async (nutrition = null) => {
    if (!googleAuthData) {
      return { success: false, error: 'Данные Apple не найдены' };
    }

    try {
      console.log('📝 Completing onboarding with saved Apple token...');
      
      // Подготавливаем данные опроса
      const onboardingData = {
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
        age: userData.age,
        useManualCalories: userData.useManualCalories || false,
        manualDailyCalories: userData.manualDailyCalories || undefined,
        // Добавляем данные о питании если они есть
        ...(nutrition && {
          dailyCalories: nutrition.dailyCalories,
          dailyProteins: nutrition.dailyProteins,
          dailyCarbs: nutrition.dailyCarbs,
          dailyFats: nutrition.dailyFats,
          dailyWaterMl: nutrition.dailyWaterMl,
        }),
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

      // Используем сохраненный idToken (onboardingToken) для завершения onboarding
      const idToken = googleAuthData.onboardingToken || googleAuthData.accessToken;
      
      if (idToken) {
        console.log('✅ Using saved idToken to complete Apple registration');
        
        // Используем новый эндпоинт для завершения onboarding с правильным форматом
        const payload = {
          idToken: idToken,
          isClerkToken: true, // Для Apple это Clerk токен
          onboardingData: onboardingData,
        };
        
        // Добавляем userId если есть (для Clerk)
        if (googleAuthData.userId) {
          payload.userId = googleAuthData.userId;
        }
        
        console.log('📝 Sending complete-onboarding request (Apple):', {
          hasIdToken: !!payload.idToken,
          isClerkToken: payload.isClerkToken,
          hasUserId: !!payload.userId,
          onboardingDataKeys: Object.keys(payload.onboardingData),
        });
        
        const response = await apiService.completeOnboarding(payload);

        // Проверяем, есть ли конфликт аккаунтов
        if (response.data?.accountExists === true) {
          console.log('⚠️ Account conflict detected (Apple) - showing resolution dialog');
          
          // Показываем диалог для разрешения конфликта
          return new Promise((resolve) => {
            Alert.alert(
              String(t('auth.accountExistsTitle')),
              String(t('auth.accountExistsMessage')),
              [
                {
                  text: String(t('auth.useExistingAccount')),
                  style: 'default',
                  onPress: async () => {
                    console.log('✅ User chose to use existing account (Apple)');
                    const conflictResponse = await apiService.resolveAccountConflict({
                      idToken: idToken,
                      isClerkToken: true,
                      userId: googleAuthData.userId,
                      useExisting: true,
                    });
                    
                    if (conflictResponse.success && conflictResponse.data) {
                      await saveAuthToken(conflictResponse.data.access_token, conflictResponse.data.user);
                      await loadUserProfile(conflictResponse.data.access_token);
                      await registerDeviceNotifications(null, conflictResponse.data.access_token);
                      setGoogleAuthData(null);
                      setIsNewUserInOnboarding(false);
                      console.log('✅ Account conflict resolved - using existing account (Apple)');
                      resolve({ success: true, data: conflictResponse.data });
                    } else {
                      resolve({ success: false, error: conflictResponse.error || String(t('auth.errorLogin')) });
                    }
                  },
                },
                {
                  text: String(t('auth.replaceWithNewData')),
                  style: 'destructive',
                  onPress: async () => {
                    console.log('✅ User chose to replace with new data (Apple)');
                    const conflictResponse = await apiService.resolveAccountConflict({
                      idToken: idToken,
                      isClerkToken: true,
                      userId: googleAuthData.userId,
                      useExisting: false,
                      onboardingData: onboardingData,
                    });
                    
                    if (conflictResponse.success && conflictResponse.data) {
                      await saveAuthToken(conflictResponse.data.access_token, conflictResponse.data.user);
                      await loadUserProfile(conflictResponse.data.access_token);
                      await registerDeviceNotifications(null, conflictResponse.data.access_token);
                      setGoogleAuthData(null);
                      setIsNewUserInOnboarding(false);
                      console.log('✅ Account conflict resolved - replaced with new data (Apple)');
                      resolve({ success: true, data: conflictResponse.data });
                    } else {
                      resolve({ success: false, error: conflictResponse.error || String(t('auth.errorReplace')) });
                    }
                  },
                },
              ],
              { cancelable: false }
            );
          });
        }

        if (response.success && response.data) {
          // Сохраняем новый токен и данные пользователя
          await saveAuthToken(response.data.access_token, response.data.user);
          
          // Загружаем полный профиль с сервера
          await loadUserProfile(response.data.access_token);

          // Регистрируем устройство для уведомлений
          await registerDeviceNotifications();
          
          // Очищаем сохраненные данные Apple
          setGoogleAuthData(null);
          // Сбрасываем флаг нового пользователя в опросе
          setIsNewUserInOnboarding(false);
          
          console.log('✅ Apple onboarding completed successfully');
          return { success: true, data: response.data };
        } else {
          return { success: false, error: response.error || 'Ошибка завершения onboarding' };
        }
      } else {
        // Fallback: если токена нет, используем старый метод (для обратной совместимости)
        console.log('⚠️ No onboarding token found, using fallback method for Apple');
        
        const payload = {
          idToken: googleAuthData.accessToken,
          isClerkToken: true,
          onboardingData: onboardingData,
        };
        
        if (googleAuthData.userId) {
          payload.userId = googleAuthData.userId;
        }
        
        const response = await apiService.appleSignIn(payload);

        if (response.success && response.data) {
          await saveAuthToken(response.data.access_token, response.data.user);
          await loadUserProfile(response.data.access_token);
          await registerDeviceNotifications();
          setGoogleAuthData(null);
          setIsNewUserInOnboarding(false);
          return { success: true, data: response.data };
        } else {
          return { success: false, error: response.error || 'Ошибка регистрации через Apple' };
        }
      }
    } catch (error) {
      console.error('Apple Registration exception:', error);
      return { 
        success: false, 
        error: error?.message || error?.toString() || 'Ошибка регистрации через Apple' 
      };
    }
  };

  return (
    <OnboardingContext.Provider value={{
      userData,
      updateUserData,
      updateMultipleFields,
      authToken,
      googleAuthData,
      isNewUserInOnboarding,
      setIsNewUserInOnboarding,
      checkEmailByGoogle,
      checkEmailByApple,
      checkEmailByPhone,
      registerWithGoogle,
      registerWithApple,
      saveAuthToken,
      loadAuthToken,
      clearAuthToken,
      registerUser,
      loginUser,
      logoutUser,
      googleSignIn,
      appleSignIn,
      userProfile,
      isLoadingProfile,
      loadUserProfile,
      loadCachedProfile,
      updateProfileField,
      updateUserProfile,
      deleteAccount,
      registerDeviceNotifications,
    }}>
      {children}
    </OnboardingContext.Provider>
  );
};

