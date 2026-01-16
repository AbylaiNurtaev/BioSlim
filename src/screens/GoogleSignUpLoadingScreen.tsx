import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, CommonActions } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import Rate, { AndroidMarket } from 'react-native-rate';
import { useOnboarding } from '../context/OnboardingContext';
import { useNutrition } from '../context/NutritionContext';
import { useLanguage } from '../context/LanguageContext';
import { apiService, WellnessLog } from '../services/api';
import { COLORS } from '../constants/colors';

const GoogleSignUpLoadingScreen = () => {
  const navigation = useNavigation();
  const { authToken, isNewUserInOnboarding } = useOnboarding();
  const { getNutritionByDate } = useNutrition();
  const { t } = useLanguage();
  const lottieRef = useRef<LottieView>(null);
  const [startTime] = useState(Date.now());
  const [hasNavigated, setHasNavigated] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [hasRequestedRate, setHasRequestedRate] = useState(false);

  // Функция для загрузки всех необходимых данных
  const loadAllData = async () => {
    if (!authToken || isLoadingData || dataLoaded) return;

    setIsLoadingData(true);
    console.log('📦 Начинаем загрузку всех данных...');

    try {
      // Получаем даты недели
      const today = new Date();
      const getWeekDates = () => {
        const dates: Date[] = [];
        for (let i = 0; i < 7; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() - i);
          dates.push(date);
        }
        return dates;
      };

      const formatDateForAPI = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const weekDates = getWeekDates();
      const dateKeys = weekDates.map(formatDateForAPI);
      const todayKey = formatDateForAPI(today);

      // 1. Загружаем nutrition данные для всех дней недели параллельно
      console.log('📊 Загружаем nutrition данные...');
      const nutritionPromises = [
        ...dateKeys.map((date) => getNutritionByDate(date)),
        getNutritionByDate(todayKey),
      ];
      await Promise.all(nutritionPromises);
      console.log('✅ Nutrition данные загружены');

      // 2. Загружаем wellness данные для всех дней недели параллельно
      console.log('😴 Загружаем wellness данные...');
      const wellnessPromises = dateKeys.map(async (date) => {
        try {
          const result = await apiService.getWellnessByDate(authToken, date);
          if (result.success && result.data) {
            const wellnessLog = (result.data as any)?.data || result.data;
            if (wellnessLog && wellnessLog.sleepHours && wellnessLog.stressLevel) {
              return { date, data: wellnessLog as WellnessLog };
            }
          }
          return { date, data: null };
        } catch (error) {
          console.error(`Error loading wellness for ${date}:`, error);
          return { date, data: null };
        }
      });
      await Promise.all(wellnessPromises);
      console.log('✅ Wellness данные загружены');

      // 3. Загружаем hydration данные за сегодня
      console.log('💧 Загружаем hydration данные...');
      try {
        const hydrationResult = await apiService.getHydrationDaily(authToken, todayKey);
        if (hydrationResult.success && hydrationResult.data) {
          console.log('✅ Hydration данные загружены');
        }
      } catch (error) {
        console.error('Error loading hydration:', error);
      }

      // 4. Загружаем daily calories
      console.log('🔥 Загружаем daily calories...');
      try {
        const caloriesResult = await apiService.getDailyCalories(authToken, 10);
        if (caloriesResult.success && caloriesResult.data) {
          console.log('✅ Daily calories загружены');
        }
      } catch (error) {
        console.error('Error loading daily calories:', error);
      }

      setDataLoaded(true);
      console.log('✅ Все данные успешно загружены!');
    } catch (error) {
      console.error('❌ Ошибка при загрузке данных:', error);
      // Даже при ошибке помечаем как загруженные, чтобы не блокировать пользователя
      setDataLoaded(true);
    } finally {
      setIsLoadingData(false);
    }
  };

  // Функция для запроса оценки приложения
  const handleRateApp = () => {
    if (hasRequestedRate) return;
    
    setHasRequestedRate(true);
    
    const options = {
      AppleAppID: "6756468547", // TODO: Замените на реальный Apple App ID из App Store Connect
      GooglePackageName: "com.calify.app",
      preferInApp: true, // Использовать системное окно, если доступно
      openAppStoreIfInAppFails: true, // Если лимит исчерпан, открыть страницу в сторе
    };
    
    Rate.rate(options, (success, error) => {
      if (success) {
        // Пользователь увидел окно (или хотя бы попытались показать)
        console.log("✅ Окно оценки вызвано успешно");
      }
      if (error) {
        console.log("⚠️ Ошибка при вызове окна оценки:", error);
      }
    });
  };

  useEffect(() => {
    // Запускаем анимацию
    if (lottieRef.current) {
      lottieRef.current.play();
    }

    // Начинаем загрузку данных, если есть токен (даже для новых пользователей)
    if (authToken && !dataLoaded && !isLoadingData) {
      console.log('🔄 Запускаем загрузку данных, isNewUserInOnboarding:', isNewUserInOnboarding);
      loadAllData();
    }

    // Проверяем каждые 100ms, можно ли переходить на Main
    const checkInterval = setInterval(() => {
      if (hasNavigated) {
        clearInterval(checkInterval);
        return;
      }

      const elapsed = Date.now() - startTime;
      const minTimePassed = elapsed >= 3000; // Минимум 3 секунды
      const maxTimeExceeded = elapsed >= 10000; // Максимум 10 секунд - принудительный переход
      const registrationComplete = authToken && !isNewUserInOnboarding;
      
      // Разрешаем переход если:
      // 1. Прошло минимум 3 секунды И (регистрация завершена И данные загружены ИЛИ нет токена)
      // 2. ИЛИ прошло максимум 10 секунд И есть токен (принудительный переход)
      const canNavigate = 
        (minTimePassed && registrationComplete && (dataLoaded || !authToken)) ||
        (maxTimeExceeded && authToken);

      if (canNavigate) {
        console.log('🚀 Навигация разрешена:', {
          elapsed,
          minTimePassed,
          maxTimeExceeded,
          authToken: !!authToken,
          isNewUserInOnboarding,
          registrationComplete,
          dataLoaded,
        });

        setHasNavigated(true);
        clearInterval(checkInterval);

        // Если это новый пользователь, который только что завершил регистрацию,
        // показываем окно оценки после небольшой задержки
        if (registrationComplete && !hasRequestedRate) {
          // Задержка 1.5 секунды, чтобы пользователь увидел завершение анимации
          setTimeout(() => {
            handleRateApp();
          }, 1500);
        }

        // Навигируем на Main
        setTimeout(() => {
          try {
            // Используем reset для перехода на Main и очистки истории навигации
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: 'Main' }],
              })
            );
            console.log('✅ Navigation to Main successful');
          } catch (error) {
            console.error('❌ Navigation error:', error);
            // Fallback через navigate
            try {
              navigation.navigate('Main' as never);
              console.log('✅ Navigation to Main via navigate successful');
            } catch (e2) {
              console.error('❌ Navigate error:', e2);
            }
          }
        }, 500);
      }
    }, 100);

    return () => {
      clearInterval(checkInterval);
      if (lottieRef.current) {
        lottieRef.current.pause();
      }
    };
  }, [authToken, isNewUserInOnboarding, navigation, startTime, hasNavigated, dataLoaded, isLoadingData]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.lottieContainer}>
          <LottieView
            ref={lottieRef}
            source={require('../../assets/lottie/fire.json')}
            autoPlay
            loop={true}
            style={styles.lottie}
          />
        </View>
        <Text style={styles.title}>
          {isNewUserInOnboarding ? String(t('googleLoading.creatingAccount')) : String(t('googleLoading.loadingData'))}
        </Text>
        <Text style={styles.subtitle}>
          {isLoadingData ? String(t('googleLoading.pleaseWait')) : String(t('googleLoading.almostReady'))}
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  lottieContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
  },
});

export default GoogleSignUpLoadingScreen;

