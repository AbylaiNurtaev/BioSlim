import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { X } from 'lucide-react-native';
import Rate, { AndroidMarket } from 'react-native-rate';
import { useLanguage } from '../context/LanguageContext';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen } from '../utils/responsive';

/**
 * Функция расчета времени достижения цели (в днях)
 * Учитывает: ИМТ, цель (похудение/набор), разницу веса, скорость изменения
 * Возвращает значение от 30 до 100 дней с рандомизацией
 */
const calculateGoalTime = (userData) => {
  const currentWeight = Number(userData.weight) || 70;
  const targetWeight = Number(userData.targetWeight) || 70;
  const height = Number(userData.height) || 170;
  const goal = userData.goal || 'maintain';
  const speed = userData.speed || 'moderate';

  // Рассчитываем ИМТ
  const heightInMeters = height / 100;
  const bmi = currentWeight / (heightInMeters * heightInMeters);

  // Разница веса
  const weightDiff = Math.abs(currentWeight - targetWeight);

  // Базовое время в зависимости от цели
  let baseDays = 60; // Среднее значение

  if (goal === 'lose' || goal === 'похудение') {
    // Для похудения учитываем ИМТ и разницу веса
    // Базовое время: 30 дней + 7 дней на каждый кг
    baseDays = 30 + (weightDiff * 7);
    
    if (bmi >= 30) {
      // Ожирение - можно худеть быстрее в начале
      baseDays *= 0.9;
    } else if (bmi >= 25) {
      // Избыточный вес - нормальная скорость
      baseDays *= 1.0;
    } else {
      // Нормальный вес - немного медленнее
      baseDays *= 1.1;
    }

    // Учитываем скорость
    if (speed === 'fast' || speed === 'быстро') {
      baseDays *= 0.75; // Быстрее на 25%
    } else if (speed === 'slow' || speed === 'медленно') {
      baseDays *= 1.3; // Медленнее на 30%
    }
  } else if (goal === 'gain' || goal === 'набор массы') {
    // Для набора массы: 30 дней + 5 дней на каждый кг (более реалистично)
    // Для 5кг: 30 + 25 = 55 дней (вместо 100+)
    baseDays = 30 + (weightDiff * 5);
    
    if (speed === 'fast' || speed === 'быстро') {
      baseDays *= 0.8; // Быстрее на 20%
    } else if (speed === 'slow' || speed === 'медленно') {
      baseDays *= 1.3; // Медленнее на 30%
    }
  } else {
    // Поддержание - минимальное время
    baseDays = 30 + (weightDiff * 3);
  }

  // Ограничиваем диапазон 30-100 дней
  baseDays = Math.max(30, Math.min(100, baseDays));

  // УБИРАЕМ рандомизацию для стабильности значений
  // Используем детерминированный расчет на основе данных пользователя
  // Добавляем небольшое смещение на основе суммы веса и роста для детерминированности
  const deterministicOffset = ((currentWeight + height) % 7) - 3; // От -3 до +3
  const finalDays = Math.round(baseDays + deterministicOffset);

  // Убеждаемся что не получили круглое число (50, 60, 70 и т.д.)
  let finalResult = finalDays;
  if (finalResult % 10 === 0) {
    // Если получилось круглое число, добавляем детерминированное смещение от 1 до 9
    const offset = ((currentWeight + height) % 9) + 1;
    finalResult += offset;
  }

  // Финальная проверка диапазона
  return Math.max(30, Math.min(100, finalResult));
};

const GoalTimeScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const { userData, authToken, loadUserProfile, updateUserData, userProfile } = useOnboarding();
  const params = route?.params || {};
  const { onNext, isExistingUser, goalDays: passedGoalDays } = params; // isExistingUser - флаг для старых пользователей, passedGoalDays - переданное значение дней
  const isMountedRef = useRef(true);
  const [hasCalledNext, setHasCalledNext] = useState(false);
  
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;
  const scale = useRef(new Animated.Value(0.9)).current;
  const numberOpacity = useRef(new Animated.Value(0)).current;
  const numberScale = useRef(new Animated.Value(0.5)).current;
  const [displayedDays, setDisplayedDays] = useState(1);
  const [counterFinished, setCounterFinished] = useState(false);
  const autoNextTimerRef = useRef(null);
  const [hasRequestedRate, setHasRequestedRate] = useState(false);
  const appStateRef = useRef(AppState.currentState);
  const rateAppShownRef = useRef(false);
  
  // ФИКСИРУЕМ значение goalDays в useRef, чтобы оно не менялось во время анимации
  const fixedGoalDaysRef = useRef(null);

  // Рассчитываем время достижения цели
  const goalDays = useMemo(() => {
    // Если передано значение дней (например, при нажатии на "Осталось X дней"), используем его
    if (passedGoalDays) {
      return passedGoalDays;
    }
    
    // ПРИОРИТЕТ 1: Вычисляем из goalEndDate (динамическое значение)
    const goalEndDateSource = userProfile?.goalEndDate || userData?.goalEndDate;
    if (goalEndDateSource) {
      try {
        const goalEndDate = new Date(goalEndDateSource);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        goalEndDate.setHours(0, 0, 0, 0);
        const diffTime = goalEndDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const calculatedDays = Math.max(0, diffDays);
        // Если получили валидное значение, возвращаем его
        if (calculatedDays > 0 && calculatedDays <= 1000) {
          return calculatedDays;
        }
      } catch (error) {
        console.warn('Error calculating days from goalEndDate:', error);
      }
    }
    
    // ПРИОРИТЕТ 2: Если это старый пользователь и у него есть daysRemaining, используем его
    if (isExistingUser && userProfile?.daysRemaining !== undefined && userProfile?.daysRemaining !== null) {
      return Number(userProfile.daysRemaining);
    }
    
    // ПРИОРИТЕТ 3: Если это старый пользователь и у него есть goalDays в профиле, используем его
    if (isExistingUser && userProfile?.goalDays) {
      return Number(userProfile.goalDays);
    }
    
    // ПРИОРИТЕТ 4: Иначе рассчитываем из данных пользователя
    const calculated = calculateGoalTime(userData);
    return calculated;
  }, [userData, isExistingUser, passedGoalDays, userProfile]);
  
  // Фиксируем значение goalDays при первом расчете, чтобы оно не менялось во время анимации
  useEffect(() => {
    if (goalDays && fixedGoalDaysRef.current === null) {
      fixedGoalDaysRef.current = goalDays;
    }
  }, [goalDays]);
  
  // Используем зафиксированное значение для анимации (используем useMemo для стабильности)
  const finalGoalDays = useMemo(() => {
    return fixedGoalDaysRef.current || goalDays;
  }, [goalDays]);

  // Сохраняем goalDays, goalStartDate и goalEndDate в контекст для использования при регистрации (после рендеринга)
  // Используем useRef чтобы избежать повторных обновлений
  const lastSavedGoalDaysRef = useRef(null);
  useEffect(() => {
    // Используем зафиксированное значение для сохранения
    const daysToSave = finalGoalDays || goalDays;
    if (!isExistingUser && daysToSave && !passedGoalDays) {
      // Сохраняем только если значение изменилось с последнего сохранения
      if (lastSavedGoalDaysRef.current !== daysToSave) {
        lastSavedGoalDaysRef.current = daysToSave;
        // Используем setTimeout чтобы убедиться, что обновление происходит после рендеринга
        const timeoutId = setTimeout(() => {
          if (isMountedRef.current) {
            // Вычисляем goalStartDate и goalEndDate из goalDays
            const now = new Date();
            const goalStartDate = now.toISOString();
            const endDate = new Date(now);
            endDate.setDate(endDate.getDate() + daysToSave);
            const goalEndDate = endDate.toISOString();
            
            // Сохраняем все три поля одновременно
            updateUserData('goalDays', daysToSave);
            updateUserData('goalStartDate', goalStartDate);
            updateUserData('goalEndDate', goalEndDate);
            
            console.log('✅ GoalTimeScreen - Saved to userData:', {
              goalDays: daysToSave,
              goalStartDate,
              goalEndDate
            });
          }
        }, 0);
        return () => clearTimeout(timeoutId);
      }
    }
  }, [goalDays, finalGoalDays, isExistingUser, passedGoalDays, updateUserData]);

  // Анимация счетчика
  const animateCounter = useRef(null);
  
  const startCounterAnimation = (targetDays) => {
    // Очищаем предыдущий интервал если есть
    if (animateCounter.current) {
      clearInterval(animateCounter.current);
      animateCounter.current = null;
    }
    
    if (!targetDays || targetDays < 1) {
      return;
    }
    
    // Сбрасываем счетчик в начальное состояние
    setDisplayedDays(1);
    setCounterFinished(false);

    const duration = 2000; // 2 секунды на всю анимацию
    const steps = targetDays - 1;
    
    if (steps <= 0) {
      setDisplayedDays(targetDays);
      // Если шагов нет, сразу помечаем как завершенное
      setTimeout(() => {
        if (isMountedRef.current) {
          setCounterFinished(true);
        }
      }, 2000); // Небольшая задержка чтобы увидеть число
      return;
    }

    const stepDuration = Math.max(10, duration / steps); // Минимум 10мс между шагами
    let currentStep = 1;

    animateCounter.current = setInterval(() => {
      if (!isMountedRef.current) {
        if (animateCounter.current) {
          clearInterval(animateCounter.current);
          animateCounter.current = null;
        }
        return;
      }
      
      currentStep++;
      if (currentStep <= targetDays) {
        setDisplayedDays(currentStep);
      } else {
        if (animateCounter.current) {
          clearInterval(animateCounter.current);
          animateCounter.current = null;
        }
        // Помечаем что счетчик завершен
        setCounterFinished(true);
      }
    }, stepDuration);
  };

  // Функция для запроса оценки приложения
  const handleRateApp = () => {
    if (hasRequestedRate) return;
    
    setHasRequestedRate(true);
    rateAppShownRef.current = true;
    
    const options = {
      AppleAppID: "6756468547",
      GooglePackageName: "com.calify.app",
      preferInApp: true,
      openAppStoreIfInAppFails: true,
    };
    
    Rate.rate(options, (success, error) => {
      if (success) {
        console.log("✅ Окно оценки вызвано успешно");
      }
      if (error) {
        console.log("⚠️ Ошибка при вызове окна оценки:", error);
        // Если ошибка, все равно переходим дальше через AppState
      }
    });
  };

  // Отслеживаем изменение состояния приложения для определения когда пользователь вернулся из окна оценки
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      // Если окно оценки было показано и приложение снова стало активным
      if (
        rateAppShownRef.current &&
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        console.log('✅ Пользователь вернулся из окна оценки');
        // Переходим на следующую страницу только после того как пользователь вернулся
        setTimeout(() => {
          if (isMountedRef.current && !hasCalledNext) {
            handleContinue();
          }
        }, 300);
        rateAppShownRef.current = false;
      }

      appStateRef.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [hasCalledNext]);

  // Убираем автоматическое закрытие для модального окна (isExistingUser)
  // Автоматическое закрытие только для новых пользователей при регистрации
  useEffect(() => {
    if (counterFinished && !hasCalledNext && !isExistingUser) {
      // Показываем окно оценки после завершения счетчика
      // Переход на следующую страницу произойдет только после того как пользователь вернется из окна оценки
      if (!hasRequestedRate) {
        setTimeout(() => {
          handleRateApp();
        }, 1000); // Задержка 1 секунда, чтобы пользователь увидел финальное число
      }
    }
  }, [counterFinished, hasCalledNext, isExistingUser, hasRequestedRate]);

  useEffect(() => {
    return () => {
      if (animateCounter.current) {
        clearInterval(animateCounter.current);
      }
      if (autoNextTimerRef.current) {
        clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  const handleContinue = async () => {
    try {
      // Если это старый пользователь, сохраняем goalDays через API
      // Используем зафиксированное значение
      const daysToSave = finalGoalDays || goalDays;
      
      // ВАЛИДАЦИЯ: убеждаемся, что daysToSave - это валидное число
      const daysToSaveNumber = Number(daysToSave);
      if (isNaN(daysToSaveNumber) || daysToSaveNumber <= 0 || daysToSaveNumber < 30 || daysToSaveNumber > 100) {
        console.error('❌ GoalTimeScreen: Invalid daysToSave value:', daysToSave, 'Expected number between 30 and 100');
        // Продолжаем выполнение, но не сохраняем некорректное значение
      } else if (isExistingUser && authToken) {
        try {
          const { apiService } = require('../services/api');
          // ВАЖНО: передаем число, а не строку
          const result = await apiService.updateGoalDays(authToken, daysToSaveNumber);
          if (result.success) {
            console.log('✅ GoalDays updated successfully:', result.data);
            // Обновляем профиль
            await loadUserProfile();
          } else {
            console.error('❌ Failed to update goalDays:', result.error);
          }
        } catch (error) {
          console.error('❌ Error updating goalDays:', error);
        }
      }

      const currentOnNext = route?.params?.onNext;
      if (currentOnNext && typeof currentOnNext === 'function') {
        console.log('🚀 GoalTimeScreen: Auto continue');
        setHasCalledNext(true);
        currentOnNext();
      } else {
        console.warn('⚠️ GoalTimeScreen: onNext is not available');
        // Если нет onNext и это старый пользователь, просто закрываем экран
        if (isExistingUser && navigation?.canGoBack?.()) {
          navigation.goBack();
        }
      }
    } catch (error) {
      console.error('❌ Error calling onNext in GoalTimeScreen:', error);
    }
  };

  const handleClose = () => {
    // Мгновенное закрытие без загрузки данных
    const currentOnNext = route?.params?.onNext;
    if (currentOnNext && typeof currentOnNext === 'function') {
      currentOnNext();
    } else if (isExistingUser && navigation?.canGoBack?.()) {
      navigation.goBack();
    }
  };

  // Сбрасываем состояние при фокусе на экране
  useFocusEffect(
    React.useCallback(() => {
      setHasCalledNext(false);
      setDisplayedDays(1);
      setCounterFinished(false);
      isMountedRef.current = true;
      // Сбрасываем зафиксированное значение при фокусе, чтобы пересчитать при необходимости
      fixedGoalDaysRef.current = null;
    }, [])
  );

  useEffect(() => {
    isMountedRef.current = true;
    setDisplayedDays(1); // Сбрасываем счетчик
    setCounterFinished(false); // Сбрасываем флаг завершения
    
    // Очищаем предыдущие таймеры и интервалы
    if (autoNextTimerRef.current) {
      clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
    if (animateCounter.current) {
      clearInterval(animateCounter.current);
      animateCounter.current = null;
    }
    
    // Фиксируем значение goalDays ПЕРЕД началом анимации, если оно еще не зафиксировано
    if (goalDays && fixedGoalDaysRef.current === null) {
      fixedGoalDaysRef.current = goalDays;
    }
    
    // Анимация появления контента
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Анимация появления числа с задержкой
      Animated.parallel([
        Animated.timing(numberOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(numberScale, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Используем зафиксированное значение или текущее goalDays
        const targetDays = fixedGoalDaysRef.current || goalDays;
        if (isMountedRef.current && targetDays) {
          // Анимация счетчика от 1 до targetDays
          startCounterAnimation(targetDays);
        }
      });
    });

    return () => {
      isMountedRef.current = false;
      if (autoNextTimerRef.current) {
        clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      if (animateCounter.current) {
        clearInterval(animateCounter.current);
        animateCounter.current = null;
      }
    };
  }, [navigation, goalDays]);

  return (
    <View style={styles.gradientBackground}>
      <SafeAreaView style={styles.container}>
        {/* Крестик для закрытия (только для модального окна) */}
        {isExistingUser && (
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View style={styles.closeButtonInner}>
              <X size={24} color="#1F2937" strokeWidth={2.5} />
            </View>
          </TouchableOpacity>
        )}
        <View style={styles.content}>
        {/* Lottie анимация сверху */}
        <View style={styles.lottieContainer}>
          <LottieView
            source={require('../../assets/Run.json')}
            autoPlay
            loop={true}
            style={styles.lottie}
          />
        </View>

        <Animated.View
          style={[
            styles.centerContent,
            {
              opacity,
              transform: [{ translateY }, { scale }],
            },
          ]}
        >
          <Text style={styles.title}>
            {t('goalTime.title')}
          </Text>
          
          <View style={styles.valueContainer}>
            <Animated.View
              style={[
                styles.valueWrapper,
                {
                  opacity: numberOpacity,
                  transform: [{ scale: numberScale }],
                }
              ]}
            >
              <LinearGradient
                colors={['#F97316', '#EA580C', '#DC2626']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradient}
              >
                <Text style={styles.value}>
                  {displayedDays}
                </Text>
              </LinearGradient>
            </Animated.View>
            <Text style={styles.unit}>
              {t('goalTime.days')}
            </Text>
          </View>
          
          <Text style={styles.description}>
            {t('goalTime.description')}
          </Text>
        </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  gradientBackground: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  lottieContainer: {
    width: '100%',
    height: 250,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  lottie: {
    width: 250,
    height: 250,
  },
  centerContent: {
    alignItems: 'center',
  },
  title: {
    fontSize: isVerySmallScreen ? 22 : 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 48,
    marginTop: 20,
    textAlign: 'center',
    lineHeight: isVerySmallScreen ? 30 : 36,
    paddingHorizontal: 20,
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 32,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  valueWrapper: {
    marginRight: 12,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 2,
    borderColor: 'rgba(249, 115, 22, 0.3)',
  },
  gradient: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  value: {
    fontSize: isVerySmallScreen ? 80 : 96,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -3,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 6,
  },
  unit: {
    fontSize: isVerySmallScreen ? 28 : 36,
    fontWeight: '700',
    color: '#1F2937',
  },
  description: {
    fontSize: isVerySmallScreen ? 16 : 18,
    fontWeight: '500',
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: isVerySmallScreen ? 24 : 28,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 24,
    zIndex: 1000,
  },
  closeButtonInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
});

export default GoalTimeScreen;

