import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Animated, {
  useSharedValue,
  withTiming,
  Easing,
  useAnimatedProps,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import LottieView from 'lottie-react-native';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen } from '../utils/responsive';
import { apiService } from '../services/api';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const CaloriesModeScreen = () => {
  const navigation = useNavigation();
  const {
    userData,
    googleAuthData,
    registerWithGoogle,
    registerWithApple,
    registerUser,
    setIsNewUserInOnboarding,
  } = useOnboarding();
  const { t } = useLanguage();
  const isMountedRef = useRef(true);

  const progress = useSharedValue(0);
  const [nutritionData, setNutritionData] = useState(null);
  const [apiFinished, setApiFinished] = useState(false);
  const [circleFinished, setCircleFinished] = useState(false);
  const [lottieFinished, setLottieFinished] = useState(false);
  const lottieRef = useRef(null);
  const [progressPercent, setProgressPercent] = useState(0);

  /* -------------------- SVG -------------------- */
  const circleAnimatedProps = useAnimatedProps(() => {
    const radius = 80;
    const circumference = 2 * Math.PI * radius;
    return {
      strokeDashoffset: circumference * (1 - progress.value),
    };
  });

  /* -------------------- API -------------------- */
  const calculateNutrition = async () => {
    try {
      const requestData = {
        gender: userData.gender === 'мужской' || userData.gender === 'male' ? 'male' : 'female',
        height: Number(userData.height) || 170,
        weight: Number(userData.weight) || 60,
        age: Number(userData.age) || 25,
        goal:
          userData.goal === 'похудение' || userData.goal === 'lose'
            ? 'lose'
            : userData.goal === 'набор массы' || userData.goal === 'gain'
            ? 'gain'
            : 'maintain',
        targetWeight: userData.targetWeight ? Number(userData.targetWeight) : undefined,
        dietType: userData.dietType || 'balanced',
        activityLevel: ['low', 'moderate', 'high', 'very-high'].includes(userData.activityLevel)
          ? userData.activityLevel
          : 'moderate',
      };

      const result = await apiService.calculateNutrition(requestData);

      if (!isMountedRef.current) return;

      if (result.success && result.data?.nutrition) {
        setNutritionData(result.data.nutrition);
        setApiFinished(true);
    } else {
        throw new Error(result.error || 'API error');
      }
    } catch (e) {
      console.error('❌ Calculate nutrition error:', e);
      if (!isMountedRef.current) return;
      Alert.alert('Ошибка', 'Не удалось рассчитать питание');
      setApiFinished(true); // всё равно пропускаем дальше
    }
  };

  /* -------------------- АНИМАЦИЯ КРУГА -------------------- */
  const startProgressAnimation = useCallback(async () => {
    progress.value = 0;
    setProgressPercent(0);

    progress.value = withTiming(0.25, { duration: 500, easing: Easing.out(Easing.quad) });
    runOnJS(setProgressPercent)(25);
    await new Promise(r => setTimeout(r, 600));

    progress.value = withTiming(0.5, { duration: 750, easing: Easing.inOut(Easing.quad) });
    runOnJS(setProgressPercent)(50);
    await new Promise(r => setTimeout(r, 800));

    progress.value = withTiming(0.75, { duration: 1000, easing: Easing.inOut(Easing.quad) });
    runOnJS(setProgressPercent)(75);
    await new Promise(r => setTimeout(r, 1100));

    progress.value = withTiming(
      1,
      { duration: 600, easing: Easing.out(Easing.quad) },
      () => {
        runOnJS(setProgressPercent)(100);
        runOnJS(setCircleFinished)(true);
      }
    );
  }, []);

  /* -------------------- ПЕРЕХОД -------------------- */
  const goNext = useCallback(() => {
    if (!nutritionData || !isMountedRef.current) return;

    try {
      navigation.navigate('CaloriesResult', {
        calories: nutritionData.dailyCalories,
        onNext: () => {
          if (!isMountedRef.current) return;
          try {
            navigation.navigate('MacrosResult', {
              proteins: nutritionData.dailyProteins,
              carbs: nutritionData.dailyCarbs,
              fats: nutritionData.dailyFats,
              onNext: () => {
                if (!isMountedRef.current) return;
                try {
                  navigation.navigate('WaterResult', {
                    waterMl: nutritionData.dailyWaterMl,
                    onNext: () => {
                      if (isMountedRef.current) {
                        try {
                          navigation.navigate('GoalTime', {
                            onNext: () => {
                              if (isMountedRef.current) {
                                try {
                                  navigation.navigate('Subscription', {
                                    onNext: () => {
                                      if (isMountedRef.current) {
                                        navigation.navigate('SaveData', {
                                          nutritionData,
                                          onNext: () => {
                                            if (isMountedRef.current) {
                                              handleRegister(nutritionData);
                                            }
                                          },
                                        });
                                      }
                                    },
                                  });
                                } catch (err) {
                                  console.error('❌ Navigation error (Subscription):', err);
                                  if (isMountedRef.current) {
                                    navigation.navigate('SaveData', {
                                      nutritionData,
                                      onNext: () => {
                                        if (isMountedRef.current) {
                                          handleRegister(nutritionData);
                                        }
                                      },
                                    });
                                  }
                                }
                              }
                            },
                          });
                        } catch (err) {
                          console.error('❌ Navigation error (GoalTime):', err);
                          if (isMountedRef.current) {
                            navigation.navigate('SaveData', {
                              nutritionData,
                              onNext: () => {
                                if (isMountedRef.current) {
                                  handleRegister(nutritionData);
                                }
                              },
                            });
                          }
                        }
                      }
                    },
                  });
                } catch (err) {
                  console.error('❌ Navigation error (WaterResult):', err);
                  if (isMountedRef.current) {
                    handleRegister(nutritionData);
                  }
                }
              },
            });
          } catch (err) {
            console.error('❌ Navigation error (MacrosResult):', err);
            if (isMountedRef.current) {
              handleRegister(nutritionData);
            }
          }
        },
      });
    } catch (err) {
      console.error('❌ Navigation error (CaloriesResult):', err);
      if (isMountedRef.current) {
        handleRegister(nutritionData);
      }
    }
  }, [nutritionData, navigation]);

  /* -------------------- РЕГИСТРАЦИЯ -------------------- */
  const handleRegister = async nutrition => {
    if (!isMountedRef.current) return;

    try {
      if (!googleAuthData) {
        console.log('⚠️ CaloriesModeScreen: googleAuthData not found, redirecting to SignUp');
        // Если нет данных авторизации, переводим на страницу регистрации
        setTimeout(() => {
          if (isMountedRef.current) {
            navigation.navigate('SignUp');
          }
        }, 300);
        return;
      }

      if (googleAuthData.provider === 'apple') {
        const result = await registerWithApple(nutrition);
        if (result.success) {
          setIsNewUserInOnboarding(false);
          // После успешной регистрации переходим на главный экран
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        } else {
          Alert.alert('Ошибка', result.error || 'Не удалось зарегистрироваться через Apple');
        }
      } else if (googleAuthData?.provider === 'phone') {
        // Вычисляем goalStartDate и goalEndDate из goalDays, если goalDays есть
        let goalStartDate = userData.goalStartDate;
        let goalEndDate = userData.goalEndDate;
        
        if (!goalEndDate && userData.goalDays) {
          const now = new Date();
          // goalStartDate - текущее время
          if (!goalStartDate) {
            goalStartDate = now.toISOString();
          }
          // goalEndDate - текущее время + goalDays дней
          const endDate = new Date(now);
          endDate.setDate(endDate.getDate() + userData.goalDays);
          goalEndDate = endDate.toISOString(); // ISO формат с временем
        } else if (goalEndDate && !goalStartDate) {
          // Если есть goalEndDate, но нет goalStartDate, устанавливаем текущее время
          goalStartDate = new Date().toISOString();
        }
        
        const registrationData = {
          phone: googleAuthData.phone,
          name: userData.name,
          gender: userData.gender,
          activityLevel: userData.activityLevel,
          height: userData.height,
          weight: userData.weight,
          goal: userData.goal,
          targetWeight: userData.targetWeight,
          dietType: userData.dietType,
          age: userData.age,
          useManualCalories: false,
          goalDays: userData.goalDays || undefined, // Для обратной совместимости
          goalStartDate: goalStartDate || undefined,
          goalEndDate: goalEndDate || undefined,
          ...(nutrition && {
            dailyCalories: nutrition.dailyCalories,
            dailyProteins: nutrition.dailyProteins,
            dailyCarbs: nutrition.dailyCarbs,
            dailyFats: nutrition.dailyFats,
            dailyWaterMl: nutrition.dailyWaterMl,
          }),
        };
        const result = await registerUser(registrationData);
        if (result.success) {
          setIsNewUserInOnboarding(false);
          // После успешной регистрации переходим на главный экран
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        }
      } else {
        const result = await registerWithGoogle(nutrition);
        if (result.success) {
          setIsNewUserInOnboarding(false);
          // После успешной регистрации переходим на главный экран
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        } else {
          Alert.alert('Ошибка', result.error || 'Не удалось зарегистрироваться через Google');
        }
      }
    } catch (e) {
      console.error('❌ Registration error:', e);
      Alert.alert('Ошибка', 'Не удалось зарегистрироваться');
    }
  };

  /* -------------------- СИНХРОНИЗАЦИЯ -------------------- */
  useEffect(() => {
    // Останавливаем Lottie когда круг закончил анимацию
    if (circleFinished && lottieRef.current) {
      lottieRef.current.pause();
      setLottieFinished(true);
    }
  }, [circleFinished]);

  useEffect(() => {
    if (apiFinished && circleFinished && lottieFinished) {
      goNext();
    }
  }, [apiFinished, circleFinished, lottieFinished, goNext]);

  /* -------------------- INIT -------------------- */
  useEffect(() => {
    isMountedRef.current = true;
    calculateNutrition();
    startProgressAnimation();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  /* -------------------- UI -------------------- */
  return (
    <SafeAreaView style={styles.container}>
      <NavBar onBack={() => navigation.goBack()} currentStep={9} totalSteps={9} />

      <View style={styles.center}>
        <View style={styles.circleWrapper}>
          <Svg width={260} height={260} viewBox="0 0 200 200">
            {/* Серый фон-кольцо */}
            <Circle
              cx={100}
              cy={100}
              r={80}
              stroke="#E5E7EB"
              strokeWidth={14}
              strokeLinecap="round"
              fill="none"
            />

            {/* Оранжевый прогресс */}
            <AnimatedCircle
              cx={100}
              cy={100}
              r={80}
              stroke="#F97316"
              strokeWidth={14}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={2 * Math.PI * 80}
              animatedProps={circleAnimatedProps}
              transform="rotate(-90 100 100)"
            />
          </Svg>

          <View style={styles.lottieContainer}>
            <LottieView
              ref={lottieRef}
              source={require('../../assets/lottie/fire.json')}
              autoPlay
              loop={true}
              style={styles.lottie}
            />
              </View>
        </View>

        <Text style={styles.progressText}>{progressPercent}%</Text>
        <Text style={styles.description}>{t('caloriesMode.description')}</Text>
        </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  circleWrapper: {
    width: 260,
    height: 260,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 32,
  },
  lottieContainer: {
    position: 'absolute',
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottie: {
    width: 120,
    height: 120,
  },
  progressText: {
    fontSize: isVerySmallScreen ? 32 : 40,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 12,
  },
  description: {
    fontSize: isVerySmallScreen ? 16 : 18,
    fontWeight: '600',
    color: '#4B5563',
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 24,
  },
});

export default CaloriesModeScreen;
