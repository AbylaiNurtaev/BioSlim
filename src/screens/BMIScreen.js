import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, ScrollView, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen, scaleHeight, scaleFont } from '../utils/responsive';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const BMIScreen = ({ navigation }) => {
  const { userData } = useOnboarding();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const isVerySmall = isVerySmallScreen();
  
  // Получаем пол пользователя
  const gender = userData.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  
  // Цвета в зависимости от пола
  const gradientColors = isMale 
    ? ['#FF6B35', '#F7931E'] // Оранжевый для мужчин
    : ['#EC4899', '#DB2777']; // Розовый для женщин
  const dangerGradientColors = ['#EF4444', '#DC2626']; // Красный градиент для опасных категорий
  
  // Расчет BMI
  const getBMI = () => {
    const height = parseFloat(userData.height) || 0;
    const weight = parseFloat(userData.weight) || 0;
    
    if (!height || !weight || height <= 0 || weight <= 0) return null;
    
    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);
    return parseFloat(bmi.toFixed(1));
  };

  const getBMICategory = (bmi) => {
    if (!bmi) return null;
    if (bmi < 18.5) return { text: t('heightWeight.underweight'), color: '#3b82f6' };
    if (bmi < 25) return { text: t('heightWeight.normal'), color: '#10b981' };
    if (bmi < 30) return { text: t('heightWeight.overweight'), color: '#f59e0b' };
    return { text: t('heightWeight.obesity'), color: '#ef4444' };
  };

  const bmi = getBMI();
  const bmiCategory = getBMICategory(bmi);
  // Красим блок BMI в красный для недостаточного, избыточного и ожирения
  const isDangerBmi = !!bmi && (bmi < 18.5 || bmi >= 25);
  const bmiCardGradient = isDangerBmi ? dangerGradientColors : gradientColors;

  // Анимации
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const numberAnim = useRef(new Animated.Value(0)).current;
  const [displayedBMI, setDisplayedBMI] = useState('0.0');

  useEffect(() => {
    // Анимация появления
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Анимация числа BMI
    if (bmi) {
      Animated.timing(numberAnim, {
        toValue: bmi,
        duration: 1500,
        useNativeDriver: false,
      }).start();
      
      // Обновляем отображаемое значение
      const listener = numberAnim.addListener(({ value }) => {
        setDisplayedBMI(value.toFixed(1));
      });
      
      return () => {
        numberAnim.removeListener(listener);
      };
    }
  }, [bmi]);

  const handleContinue = () => {
    navigation.navigate('Goal');
  };

  if (!bmi || !bmiCategory) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={4}
        totalSteps={9}
      />
      
      {isVerySmall ? (
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.headerContainer,
              isVerySmall && styles.headerContainerSmall,
              {
                opacity: opacityAnim,
                transform: [{ translateY: slideAnim }],
              }
            ]}
          >
            <Text style={[styles.title, isVerySmall && styles.titleSmall]}>
              {t('heightWeight.bmiLabel') || 'Ваш индекс массы тела'}
            </Text>
            <Text style={[styles.subtitle, isVerySmall && styles.subtitleSmall]}>
              {t('heightWeight.bmiSubtitle') || 'Это поможет нам лучше понять ваше состояние'}
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.bmiContainer,
              isVerySmall && styles.bmiContainerSmall,
              {
                transform: [{ scale: scaleAnim }],
                opacity: opacityAnim,
              }
            ]}
          >
            <LinearGradient
              colors={bmiCardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.bmiGradient, isVerySmall && styles.bmiGradientSmall]}
            >
              <View style={styles.bmiContent}>
                <Text style={[styles.bmiLabel, isVerySmall && styles.bmiLabelSmall]}>BMI</Text>
                <Text style={[styles.bmiValue, isVerySmall && styles.bmiValueSmall, { color: '#FFFFFF' }]}>
                  {displayedBMI}
                </Text>
                <View
                  style={[
                    styles.bmiCategory,
                    isVerySmall && styles.bmiCategorySmall,
                    { backgroundColor: isDangerBmi ? 'rgba(239, 68, 68, 0.35)' : 'rgba(255, 255, 255, 0.3)' },
                  ]}
                >
                  <Text style={[styles.bmiCategoryText, isVerySmall && styles.bmiCategoryTextSmall]}>
                    {bmiCategory.text}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          <Animated.View
            style={[
              styles.infoContainer,
              isVerySmall && styles.infoContainerSmall,
              {
                opacity: opacityAnim,
                transform: [{ translateY: slideAnim }],
              }
            ]}
          >
            <Text style={[styles.infoText, isVerySmall && styles.infoTextSmall]}>
              {t('heightWeight.bmiInfo') || 'Индекс массы тела помогает оценить соответствие веса росту'}
            </Text>
          </Animated.View>

          <View style={[styles.buttonWrapper, isVerySmall && styles.buttonWrapperSmall]}>
            <TouchableOpacity
              style={[styles.button, isVerySmall && styles.buttonSmall]}
              onPress={handleContinue}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.buttonGradient, isVerySmall && styles.buttonGradientSmall]}
              >
                <Text style={[styles.buttonText, isVerySmall && styles.buttonTextSmall]}>
                  {t('heightWeight.continue') || 'Продолжить'}
                </Text>
                {Platform.OS !== 'android' && <Text style={[styles.buttonEmoji, isVerySmall && styles.buttonEmojiSmall]}>→</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.content}>
          <Animated.View
            style={[
              styles.headerContainer,
              {
                opacity: opacityAnim,
                transform: [{ translateY: slideAnim }],
              }
            ]}
          >
            <Text style={styles.title}>{t('heightWeight.bmiLabel') || 'Ваш индекс массы тела'}</Text>
            <Text style={styles.subtitle}>
              {t('heightWeight.bmiSubtitle') || 'Это поможет нам лучше понять ваше состояние'}
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.bmiContainer,
              {
                transform: [{ scale: scaleAnim }],
                opacity: opacityAnim,
              }
            ]}
          >
            <LinearGradient
              colors={bmiCardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.bmiGradient}
            >
              <View style={styles.bmiContent}>
                <Text style={styles.bmiLabel}>BMI</Text>
                <Text style={[styles.bmiValue, { color: '#FFFFFF' }]}>
                  {displayedBMI}
                </Text>
                <View
                  style={[
                    styles.bmiCategory,
                    { backgroundColor: isDangerBmi ? 'rgba(239, 68, 68, 0.35)' : 'rgba(255, 255, 255, 0.3)' },
                  ]}
                >
                  <Text style={styles.bmiCategoryText}>{bmiCategory.text}</Text>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          <Animated.View
            style={[
              styles.infoContainer,
              {
                opacity: opacityAnim,
                transform: [{ translateY: slideAnim }],
              }
            ]}
          >
            <Text style={styles.infoText}>
              {t('heightWeight.bmiInfo') || 'Индекс массы тела помогает оценить соответствие веса росту'}
            </Text>
          </Animated.View>

          <View style={styles.buttonWrapper}>
            <TouchableOpacity
              style={styles.button}
              onPress={handleContinue}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonText}>{t('heightWeight.continue') || 'Продолжить'}</Text>
                {Platform.OS !== 'android' && <Text style={styles.buttonEmoji}>→</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: Math.max(40, scaleHeight(40)),
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  headerContainerSmall: {
    marginTop: 12,
    marginBottom: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  titleSmall: {
    fontSize: scaleFont(28),
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  subtitleSmall: {
    fontSize: scaleFont(14),
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  bmiContainer: {
    marginBottom: 32,
  },
  bmiContainerSmall: {
    marginBottom: 24,
  },
  bmiGradient: {
    borderRadius: 32,
    padding: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  bmiGradientSmall: {
    borderRadius: 24,
    padding: 24,
  },
  bmiContent: {
    alignItems: 'center',
  },
  bmiLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 16,
    letterSpacing: 2,
  },
  bmiLabelSmall: {
    fontSize: scaleFont(16),
    marginBottom: 12,
  },
  bmiValue: {
    fontSize: 72,
    fontWeight: '800',
    marginBottom: 20,
    letterSpacing: -2,
  },
  bmiValueSmall: {
    fontSize: scaleFont(56),
    marginBottom: 16,
  },
  bmiCategory: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  bmiCategorySmall: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  bmiCategoryText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bmiCategoryTextSmall: {
    fontSize: scaleFont(14),
  },
  infoContainer: {
    backgroundColor: '#f0f9ff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  infoContainerSmall: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  infoText: {
    fontSize: 15,
    color: '#1e40af',
    lineHeight: 22,
    textAlign: 'center',
  },
  infoTextSmall: {
    fontSize: scaleFont(13),
    lineHeight: 20,
  },
  buttonWrapper: {
    paddingBottom: 20,
  },
  buttonWrapperSmall: {
    paddingBottom: Math.max(20, scaleHeight(20)),
    marginTop: 16,
  },
  button: {
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonSmall: {
    borderRadius: 28,
  },
  buttonGradient: {
    height: 60,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  buttonGradientSmall: {
    height: 56,
    paddingVertical: 16,
    paddingHorizontal: 20,
    minHeight: 56,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 8,
    letterSpacing: 0.5,
  },
  buttonTextSmall: {
    fontSize: 16,
    marginRight: 6,
  },
  buttonEmoji: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  buttonEmojiSmall: {
    fontSize: scaleFont(18),
  },
});

export default BMIScreen;

