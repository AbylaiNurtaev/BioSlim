import React, { createContext, useState, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { apiService } from '../services/api';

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
  });

  const [authToken, setAuthToken] = useState(null);
  const [userProfile, setUserProfile] = useState(null); // Полный профиль пользователя
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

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
   * Сохранение токена и данных пользователя в AsyncStorage
   */
  const saveAuthToken = async (token, user = null) => {
    try {
      await AsyncStorage.setItem('access_token', token);
      setAuthToken(token);
      
      if (user) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
      }
    } catch (error) {
      console.error('Error saving token:', error);
    }
  };

  /**
   * Получение токена из AsyncStorage
   */
  const loadAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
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
   */
  const loadCachedProfile = async () => {
    try {
      const cachedProfile = await AsyncStorage.getItem('user_profile');
      if (cachedProfile) {
        const profile = JSON.parse(cachedProfile);
        setUserProfile(profile);
        console.log('Loaded profile from cache:', profile);
        return profile;
      }
      return null;
    } catch (error) {
      console.error('Error loading cached profile:', error);
      return null;
    }
  };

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
      await AsyncStorage.removeItem('access_token');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('user_profile');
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
      };

      // Удаляем пустые поля
      Object.keys(registrationData).forEach(key => {
        if (!registrationData[key]) {
          delete registrationData[key];
        }
      });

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
   * Вход через Google
   */
  const googleSignIn = async (idToken) => {
    try {
      console.log('Google Sign In with idToken...');
      
      const response = await apiService.googleSignIn(idToken);

      console.log('Google Sign In response:', response);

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
        
        // Обновляем данные пользователя
        updateMultipleFields({
          email: response.data.user.email,
          name: response.data.user.name,
        });
        return { success: true, data: response.data };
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

  return (
    <OnboardingContext.Provider value={{
      userData,
      updateUserData,
      updateMultipleFields,
      authToken,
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
    }}>
      {children}
    </OnboardingContext.Provider>
  );
};

