import React, { createContext, useState, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
    email: '',
    password: '',
    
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

  const updateUserData = (field, value) => {
    setUserData(prev => ({ ...prev, [field]: value }));
  };

  const updateMultipleFields = (fields) => {
    setUserData(prev => ({ ...prev, ...fields }));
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
   * Удаление токена и данных пользователя (выход)
   */
  const clearAuthToken = async () => {
    try {
      await AsyncStorage.removeItem('access_token');
      await AsyncStorage.removeItem('user');
      setAuthToken(null);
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
        email: dataToUse.email,
        name: dataToUse.name,
        hasPassword: !!dataToUse.password,
        source: directData ? 'direct' : 'context'
      });

      // Проверяем обязательные поля
      if (!dataToUse.email || !dataToUse.password || !dataToUse.name) {
        const missingFields = [];
        if (!dataToUse.email) missingFields.push('email');
        if (!dataToUse.password) missingFields.push('password');
        if (!dataToUse.name) missingFields.push('name');
        
        console.error('Missing required fields:', missingFields);
        return { 
          success: false, 
          error: `Не заполнены обязательные поля: ${missingFields.join(', ')}` 
        };
      }

      // Подготавливаем данные для отправки
      const registrationData = {
        email: dataToUse.email,
        password: dataToUse.password,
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
  const loginUser = async (email, password) => {
    try {
      const response = await apiService.login({ email, password });

      if (response.success && response.data) {
        // Сохраняем токен и данные пользователя
        await saveAuthToken(response.data.access_token, response.data.user);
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
      email: '',
      password: '',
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
    }}>
      {children}
    </OnboardingContext.Provider>
  );
};

