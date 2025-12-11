import React, { createContext, useState, useContext, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { apiService } from '../services/api';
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
   */
  const registerDeviceNotifications = async () => {
    try {
      if (!authToken) {
        console.log('No auth token, skipping device registration');
        return;
      }

      // Запрашиваем разрешения
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Notification permissions not granted, skipping device registration');
        return;
      }

      // Получаем push token (Expo)
      const expoToken = (await Notifications.getExpoPushTokenAsync()).data;

      // Платформа
      const platform =
        Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

      // Таймзона и локаль
      let timeZone = 'UTC';
      let locale = 'ru-RU';
      try {
        const opts = Intl.DateTimeFormat().resolvedOptions();
        if (opts.timeZone) timeZone = opts.timeZone;
        if (opts.locale) locale = opts.locale;
      } catch (e) {
        console.log('Failed to resolve Intl options, using defaults', e);
      }

      const payload = {
        token: expoToken,
        platform,
        // provider можно не указывать, поле опционально
        locale,
        timeZone,
        breakfastTime: '09:00',
        lunchTime: '13:00',
        dinnerTime: '19:00',
      };

      console.log('Registering device for notifications:', payload);
      const response = await apiService.registerDeviceAuthorization(authToken, payload);
      if (!response.success) {
        console.warn('Device registration failed:', response.error);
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
        speed: dataToUse.speed,
        dietType: dataToUse.dietType,
        weightFluctuation: dataToUse.weightFluctuation,
        useManualCalories: dataToUse.useManualCalories || false,
        manualDailyCalories: dataToUse.manualDailyCalories || undefined,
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
        await registerDeviceNotifications();
        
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
        await registerDeviceNotifications();
        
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
  };

  /**
   * Сохранение данных Google для регистрации после опроса
   * @param {string} accessToken - Clerk session token (idToken)
   * @param {string} email - Email пользователя от Clerk
   * @param {object} userData - Дополнительные данные пользователя (name и т.д.)
   */
  const checkEmailByGoogle = async (accessToken, email, userData = {}) => {
    try {
      console.log('💾 Saving Google auth data for registration:', { email, hasToken: !!accessToken });
      
      // Сохраняем данные Google для последующей регистрации
      // Сохраняем существующий onboardingToken если он есть
      setGoogleAuthData(prev => ({
        ...prev,
        accessToken, // Clerk session token
        user: { email, ...userData },
        email, // Сохраняем email отдельно для удобства
        userId: userData.userId, // Сохраняем userId если он есть
        // Сохраняем onboardingToken если он уже был установлен в googleSignIn
        onboardingToken: prev?.onboardingToken || undefined,
      }));
      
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
        const { isNewUser, requiresOnboarding, access_token } = response.data;
        
        // Если это новый пользователь, сохраняем токен для последующего завершения onboarding
        // Но НЕ загружаем профиль и НЕ переключаемся на главный экран
        if (isNewUser === true || isNewUser === 'true' || requiresOnboarding === true) {
          console.log('🆕 New user detected in googleSignIn - saving token for onboarding completion');
          
          // ВАЖНО: Устанавливаем флаг ДО сохранения токена, чтобы предотвратить переключение стека
          setIsNewUserInOnboarding(true);
          
          // Сохраняем токен во временное хранилище для использования при завершении опроса
          // НЕ сохраняем в authToken, чтобы не переключать навигацию
          if (access_token) {
            // Сохраняем токен в googleAuthData для использования при завершении опроса
            setGoogleAuthData(prev => ({
              ...prev,
              onboardingToken: access_token, // JWT токен для завершения onboarding
            }));
            console.log('💾 Saved onboarding token for later use');
          }
          
          // НЕ загружаем профиль, НЕ переключаем навигацию
          // Просто возвращаем данные с флагом isNewUser
          return { success: true, data: response.data, isNewUser: true };
        }
        
        // Если это существующий пользователь - сохраняем токен и загружаем профиль
        console.log('🔐 Existing user - saving token and loading profile');
        
        // Сохраняем токен и данные пользователя
        await saveAuthToken(response.data.access_token, response.data.user);
        
        // Загружаем полный профиль с сервера
        await loadUserProfile(response.data.access_token);

        // Регистрируем устройство для уведомлений
        await registerDeviceNotifications();
        
        // Обновляем данные пользователя
        updateMultipleFields({
          email: response.data.user.email,
          name: response.data.user.name,
        });
        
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
   * Регистрация через Google после прохождения опроса
   */
  const registerWithGoogle = async () => {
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

      // Проверяем, есть ли сохраненный токен для завершения onboarding
      if (googleAuthData.onboardingToken) {
        console.log('✅ Using saved onboarding token to complete registration');
        
        // Используем новый эндпоинт для завершения onboarding
        const response = await apiService.completeOnboarding(
          googleAuthData.onboardingToken,
          onboardingData
        );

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
      registerWithGoogle,
      saveAuthToken,
      loadAuthToken,
      clearAuthToken,
      registerUser,
      loginUser,
      logoutUser,
      googleSignIn,
      userProfile,
      isLoadingProfile,
      loadUserProfile,
      loadCachedProfile,
      updateProfileField,
      updateUserProfile,
      registerDeviceNotifications,
    }}>
      {children}
    </OnboardingContext.Provider>
  );
};

