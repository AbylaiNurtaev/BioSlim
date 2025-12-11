import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Dimensions, Animated, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';
import { scaleHeight, scaleFont, isSmallScreen, isVerySmallScreen } from '../utils/responsive';
import { ScrollView } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const WelcomeScreen = ({ navigation }) => {
  const { t, language, setLanguage } = useLanguage();
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const insets = useSafeAreaInsets();
  const isSmall = isSmallScreen();
  const isVerySmall = isVerySmallScreen();
  
  // Анимации для карточек
  const slideAnim1 = useRef(new Animated.Value(-SCREEN_WIDTH)).current;
  const slideAnim2 = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const slideAnim3 = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const opacityAnim1 = useRef(new Animated.Value(0)).current;
  const opacityAnim2 = useRef(new Animated.Value(0)).current;
  const opacityAnim3 = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    // Анимация 1-й карточки (слева)
    Animated.parallel([
      Animated.timing(slideAnim1, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim1, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
    
    // Анимация 2-й карточки (справа) с задержкой
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(slideAnim2, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim2, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    }, 150);
    
    // Анимация 3-й карточки (справа) с задержкой
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(slideAnim3, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim3, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    }, 300);
  }, []);

  const handleStart = () => {
    navigation.navigate('Name');
  };

  const handleLanguageSelect = async (lang) => {
    await setLanguage(lang);
    setShowLanguageModal(false);
  };

  const getLanguageName = (lang) => {
    switch (lang) {
      case 'ru':
        return t('language.russian');
      case 'en':
        return t('language.english');
      case 'kz':
        return t('language.kazakh');
      default:
        return t('language.russian');
    }
  };

  // Логотип приложения
  const Logo = () => (
    <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
  );

  // Векторные иконки для функций
  const CalorieIcon = () => (
    <View style={styles.iconContainer}>
      <LinearGradient
        colors={['#FF6B35', '#F7931E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconGradient}
      >
        <View style={styles.calorieIcon}>
          <View style={styles.calorieBar1} />
          <View style={styles.calorieBar2} />
          <View style={styles.calorieBar3} />
        </View>
      </LinearGradient>
    </View>
  );

  const WorkoutIcon = () => (
    <View style={styles.iconContainer}>
      <LinearGradient
        colors={['#FF6B35', '#F7931E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconGradient}
      >
        <View style={styles.workoutIcon}>
          <View style={styles.dumbbellBar} />
          <View style={styles.dumbbellWeight1} />
          <View style={styles.dumbbellWeight2} />
        </View>
      </LinearGradient>
    </View>
  );

  const GoalIcon = () => (
    <View style={styles.iconContainer}>
      <LinearGradient
        colors={['#FF6B35', '#F7931E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconGradient}
      >
        <View style={styles.goalIcon}>
          <View style={styles.targetOuter} />
          <View style={styles.targetInner} />
          <View style={styles.targetCenter} />
        </View>
      </LinearGradient>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.backgroundGradient}>
        {/* Декоративные фоновые формы */}
        <View style={styles.backgroundShape1} />
        <View style={styles.backgroundShape2} />

        {isVerySmall ? (
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              <View style={styles.headerContainer}>
                <Logo />
                <Text style={styles.title}>BioSlim</Text>
                <Text style={styles.subtitle}>
                  {t('welcome.subtitle') || 'Ваш персональный тренер для целей, тренировок и питания'}
                </Text>
                
                {/* Кнопка выбора языка */}
                <TouchableOpacity
                  style={styles.languageButton}
                  onPress={() => setShowLanguageModal(true)}
                >
                  <Text style={styles.languageButtonText}>{getLanguageName(language)}</Text>
                  <Text style={styles.languageIcon}>▼</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.featuresContainer}>
            <Animated.View 
              style={[
                styles.featureCard,
                {
                  transform: [{ translateX: slideAnim1 }],
                  opacity: opacityAnim1,
                }
              ]}
            >
              <CalorieIcon />
              <Text style={styles.featureText}>{t('welcome.feature1') || 'Отслеживание калорий'}</Text>
            </Animated.View>
            
            <Animated.View 
              style={[
                styles.featureCard,
                {
                  transform: [{ translateX: slideAnim2 }],
                  opacity: opacityAnim2,
                }
              ]}
            >
              <WorkoutIcon />
              <Text style={styles.featureText}>{t('welcome.feature2') || 'Планировщик тренировок'}</Text>
            </Animated.View>
            
            <Animated.View 
              style={[
                styles.featureCard,
                {
                  transform: [{ translateX: slideAnim3 }],
                  opacity: opacityAnim3,
                }
              ]}
            >
              <GoalIcon />
              <Text style={styles.featureText}>{t('welcome.feature3') || 'Трансформация тела'}</Text>
            </Animated.View>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.button} onPress={handleStart} activeOpacity={0.9}>
              <LinearGradient
                colors={['#FF6B35', '#F7931E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonText}>{t('welcome.startButton') || 'Начать'}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>{t('welcome.loginText') || 'Уже есть аккаунт?'}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>{t('welcome.loginLink') || 'Войдите'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
          </ScrollView>
        ) : (
          <View style={styles.content}>
            <View style={styles.headerContainer}>
              <Logo />
              <Text style={styles.title}>BioSlim</Text>
              <Text style={styles.subtitle}>
                {t('welcome.subtitle') || 'Ваш персональный тренер для целей, тренировок и питания'}
              </Text>
              
              {/* Кнопка выбора языка */}
              <TouchableOpacity
                style={styles.languageButton}
                onPress={() => setShowLanguageModal(true)}
              >
                <Text style={styles.languageButtonText}>{getLanguageName(language)}</Text>
                <Text style={styles.languageIcon}>▼</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.featuresContainer}>
              <Animated.View 
                style={[
                  styles.featureCard,
                  {
                    transform: [{ translateX: slideAnim1 }],
                    opacity: opacityAnim1,
                  }
                ]}
              >
                <CalorieIcon />
                <Text style={styles.featureText}>{t('welcome.feature1') || 'Отслеживание калорий'}</Text>
              </Animated.View>
              
              <Animated.View 
                style={[
                  styles.featureCard,
                  {
                    transform: [{ translateX: slideAnim2 }],
                    opacity: opacityAnim2,
                  }
                ]}
              >
                <WorkoutIcon />
                <Text style={styles.featureText}>{t('welcome.feature2') || 'Планировщик тренировок'}</Text>
              </Animated.View>
              
              <Animated.View 
                style={[
                  styles.featureCard,
                  {
                    transform: [{ translateX: slideAnim3 }],
                    opacity: opacityAnim3,
                  }
                ]}
              >
                <GoalIcon />
                <Text style={styles.featureText}>{t('welcome.feature3') || 'Трансформация тела'}</Text>
              </Animated.View>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.button} onPress={handleStart} activeOpacity={0.9}>
                <LinearGradient
                  colors={['#FF6B35', '#F7931E']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.buttonGradient}
                >
                  <Text style={styles.buttonText}>{t('welcome.startButton') || 'Начать'}</Text>
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.loginContainer}>
                <Text style={styles.loginText}>{t('welcome.loginText') || 'Уже есть аккаунт?'}</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                  <Text style={styles.loginLink}>{t('welcome.loginLink') || 'Войдите'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Модальное окно выбора языка */}
      <Modal
        visible={showLanguageModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('language.select')}</Text>
            
            <TouchableOpacity
              style={[styles.languageOption, language === 'ru' && styles.languageOptionActive]}
              onPress={() => handleLanguageSelect('ru')}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇷🇺</Text>
                <Text style={[styles.languageOptionText, language === 'ru' && styles.languageOptionTextActive]}>
                  {t('language.russian')}
                </Text>
              </View>
              {language === 'ru' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.languageOption, language === 'en' && styles.languageOptionActive]}
              onPress={() => handleLanguageSelect('en')}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇬🇧</Text>
                <Text style={[styles.languageOptionText, language === 'en' && styles.languageOptionTextActive]}>
                  {t('language.english')}
                </Text>
              </View>
              {language === 'en' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.languageOption, language === 'kz' && styles.languageOptionActive]}
              onPress={() => handleLanguageSelect('kz')}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇰🇿</Text>
                <Text style={[styles.languageOptionText, language === 'kz' && styles.languageOptionTextActive]}>
                  {t('language.kazakh')}
                </Text>
              </View>
              {language === 'kz' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowLanguageModal(false)}
            >
              <Text style={styles.modalCloseButtonText}>{t('profile.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  backgroundGradient: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingBottom: 0,
  },
  backgroundShape1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255, 107, 53, 0.03)',
    top: -100,
    right: -100,
  },
  backgroundShape2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(247, 147, 30, 0.04)',
    bottom: 100,
    left: -50,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: isVerySmallScreen() ? scaleHeight(8) : 16,
    paddingBottom: isVerySmallScreen() ? scaleHeight(40) : 60,
    zIndex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingTop: isVerySmallScreen() ? scaleHeight(8) : 20,
    paddingBottom: isVerySmallScreen() ? scaleHeight(24) : 32,
    zIndex: 1,
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: isVerySmallScreen() ? 0 : 8,
  },
  logo: {
    width: isVerySmallScreen() ? scaleHeight(72) : (isSmallScreen() ? 110 : 130),
    height: isVerySmallScreen() ? scaleHeight(72) : (isSmallScreen() ? 110 : 130),
    marginBottom: isVerySmallScreen() ? scaleHeight(10) : (isSmallScreen() ? 18 : 22),
  },
  title: {
    fontSize: isVerySmallScreen() ? scaleFont(32) : (isSmallScreen() ? 44 : 52),
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: isVerySmallScreen() ? scaleHeight(6) : (isSmallScreen() ? 10 : 12),
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: isVerySmallScreen() ? scaleFont(13) : (isSmallScreen() ? 16 : 17),
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: isVerySmallScreen() ? 18 : (isSmallScreen() ? 22 : 24),
    paddingHorizontal: isVerySmallScreen() ? 10 : 20,
    fontWeight: '400',
    marginBottom: isVerySmallScreen() ? scaleHeight(6) : (isSmallScreen() ? 10 : 12),
  },
  featuresContainer: {
    marginVertical: isVerySmallScreen() ? scaleHeight(12) : (isSmallScreen() ? 20 : 24),
    flex: isVerySmallScreen() ? 0 : 1,
    justifyContent: 'center',
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    paddingVertical: isVerySmallScreen() ? scaleHeight(8) : (isSmallScreen() ? 12 : 14),
    paddingHorizontal: isVerySmallScreen() ? scaleHeight(12) : (isSmallScreen() ? 18 : 20),
    borderRadius: 16,
    marginBottom: isVerySmallScreen() ? scaleHeight(8) : (isSmallScreen() ? 12 : 14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  iconContainer: {
    width: isVerySmallScreen() ? scaleHeight(36) : (isSmallScreen() ? 48 : 56),
    height: isVerySmallScreen() ? scaleHeight(36) : (isSmallScreen() ? 48 : 56),
    marginRight: isVerySmallScreen() ? scaleHeight(10) : (isSmallScreen() ? 14 : 16),
  },
  featureText: {
    fontSize: isVerySmallScreen() ? scaleFont(12) : (isSmallScreen() ? 16 : 18),
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  iconGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calorieIcon: {
    width: 32,
    height: 32,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calorieBar1: {
    width: 24,
    height: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    marginBottom: 4,
  },
  calorieBar2: {
    width: 28,
    height: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    marginBottom: 4,
  },
  calorieBar3: {
    width: 20,
    height: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  workoutIcon: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  dumbbellBar: {
    width: 20,
    height: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  dumbbellWeight1: {
    position: 'absolute',
    left: -6,
    width: 8,
    height: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  dumbbellWeight2: {
    position: 'absolute',
    right: -6,
    width: 8,
    height: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  goalIcon: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  targetOuter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    position: 'absolute',
  },
  targetInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    position: 'absolute',
  },
  targetCenter: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
  },
  buttonContainer: {
    marginBottom: isVerySmallScreen() ? scaleHeight(8) : (isSmallScreen() ? 12 : 20),
    marginTop: isVerySmallScreen() ? scaleHeight(16) : 0,
  },
  button: {
    borderRadius: 28,
    overflow: 'hidden',
    marginBottom: isVerySmallScreen() ? scaleHeight(10) : (isSmallScreen() ? 14 : 16),
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonGradient: {
    height: isVerySmallScreen() ? scaleHeight(48) : (isSmallScreen() ? 56 : 60),
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: isVerySmallScreen() ? scaleHeight(14) : (isSmallScreen() ? 16 : 18),
  },
  buttonText: {
    fontSize: isVerySmallScreen() ? scaleFont(14) : (isSmallScreen() ? 17 : 18),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  loginText: {
    fontSize: isVerySmallScreen() ? scaleFont(12) : (isSmallScreen() ? scaleFont(13) : 15),
    color: '#6B7280',
    fontWeight: '400',
  },
  loginLink: {
    fontSize: isVerySmallScreen() ? scaleFont(12) : (isSmallScreen() ? scaleFont(13) : 15),
    fontWeight: '600',
    color: '#FF6B35',
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: isSmallScreen() ? scaleHeight(7) : 9,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    marginTop: isSmallScreen() ? scaleHeight(10) : 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  languageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginRight: 6,
  },
  languageIcon: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '80%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(17, 24, 39, 0.06)',
  },
  languageOptionActive: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF6B35',
  },
  languageOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  languageFlag: {
    fontSize: 20,
  },
  languageOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  languageOptionTextActive: {
    color: '#FFFFFF',
  },
  checkmark: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalCloseButton: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  modalCloseButtonText: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '600',
  },
});

export default WelcomeScreen;
