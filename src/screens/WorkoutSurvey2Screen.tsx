import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions, ScrollView, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface WorkoutSurvey2ScreenProps {
  navigation: any;
  route?: any;
}

type WorkoutLocation = 'home' | 'gym' | 'outdoor' | null;

const WorkoutSurvey2Screen = ({ navigation, route }: WorkoutSurvey2ScreenProps) => {
  const [selectedLocation, setSelectedLocation] = useState<WorkoutLocation>(null);
  const { userProfile, userData } = useOnboarding();
  const { t } = useLanguage();
  const buttonAnimation = useRef(new Animated.Value(0)).current;
  
  // Определяем пол пользователя
  const gender = userProfile?.gender || userData?.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';

  useEffect(() => {
    Animated.timing(buttonAnimation, {
      toValue: selectedLocation !== null ? 1 : 0,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [selectedLocation]);

  const locations = [
    {
      value: 'home' as WorkoutLocation,
      title: t('workoutSurvey.location.options.home.title', 'Дома'),
      description: t('workoutSurvey.location.options.home.subtitle', 'Тренировки в домашних условиях'),
      image: isMale 
        ? require('../../assets/backgrounds/men_home.jpg')
        : require('../../assets/backgrounds/woman_home.png'),
    },
    {
      value: 'gym' as WorkoutLocation,
      title: t('workoutSurvey.location.options.gym.title', 'В тренажерном зале'),
      description: t('workoutSurvey.location.options.gym.subtitle', 'Полный доступ к оборудованию'),
      image: isMale
        ? require('../../assets/backgrounds/man_gym.png')
        : require('../../assets/backgrounds/woman_gym.png'),
    },
    {
      value: 'outdoor' as WorkoutLocation,
      title: t('workoutSurvey.location.options.outdoor.title', 'На улице'),
      description: t('workoutSurvey.location.options.outdoor.subtitle', 'Тренировки на свежем воздухе'),
      image: isMale
        ? require('../../assets/backgrounds/men_street.jpg')
        : require('../../assets/backgrounds/woman_street.jpg'),
    },
  ];

  const handleContinue = () => {
    if (selectedLocation !== null) {
      navigation.navigate('WorkoutSurvey3', {
        ...route?.params,
        workoutLocation: selectedLocation,
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButtonHeader}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>{t('workoutSurvey.location.title', 'Где вы тренируетесь?')}</Text>
            <Text style={styles.subtitle}>
              {t('workoutSurvey.location.subtitle', 'Выберите место для тренировок')}
            </Text>
          </View>
        </View>

        <View style={styles.optionsContainer}>
          {locations.map((location) => {
            const isSelected = selectedLocation === location.value;
            return (
              <TouchableOpacity
                key={location.value}
                style={[
                  styles.locationCard,
                  isSelected && styles.locationCardSelected,
                ]}
                onPress={() => setSelectedLocation(location.value)}
                activeOpacity={0.9}
              >
                <Image 
                  source={location.image}
                  style={styles.backgroundImage}
                  resizeMode="cover"
                />
                <View style={styles.overlay} />
                
                <View style={styles.locationContent}>
                  <View style={styles.locationTitleContainer}>
                    <Text style={styles.locationTitle}>
                      {location.title}
                    </Text>
                    <Text style={styles.locationDescription}>
                      {location.description}
                    </Text>
                  </View>
                  
                  {/* Радио-кнопка */}
                  <View style={styles.radioContainer}>
                    <View style={[
                      styles.radioOuter,
                      isSelected && styles.radioOuterSelected,
                    ]}>
                      {isSelected && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Кнопка Продолжить */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleContinue}
          activeOpacity={0.8}
          disabled={selectedLocation === null}
        >
          {/* Неактивный градиент */}
          <LinearGradient
            colors={['#5A6B75', '#414D54']}
            style={styles.continueButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.continueButtonText}>Продолжить</Text>
          </LinearGradient>
          
          {/* Активный градиент с анимацией */}
          <Animated.View
            style={[
              styles.activeGradientOverlay,
              {
                opacity: buttonAnimation,
              },
            ]}
          >
            <LinearGradient
              colors={['#1F2937', '#2C3640']}
              style={styles.continueButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.continueButtonText}>{t('workoutSurvey.common.continue', 'Продолжить')}</Text>
            </LinearGradient>
          </Animated.View>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 100,
  },
  header: {
    width: '100%',
    position: 'relative',
    marginBottom: 24,
    minHeight: 100,
  },
  backButtonHeader: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 1,
  },
  backButtonText: {
    fontSize: 24,
    color: COLORS.text,
    fontWeight: '300',
    lineHeight: 24,
  },
  titleContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 50,
  },
  title: {
    fontSize: 33,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: -1,
    lineHeight: 42,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textLight,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  optionsContainer: {
    gap: 12,
  },
  locationCard: {
    borderRadius: 20,
    overflow: 'hidden',
    height: 160,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    position: 'relative',
  },
  locationCardSelected: {
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  locationContent: {
    flex: 1,
    padding: 20,
    position: 'relative',
  },
  locationTitleContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 60,
  },
  locationTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    marginBottom: 4,
  },
  locationDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  radioContainer: {
    alignSelf: 'flex-end',
  },
  radioOuter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  radioOuterSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    zIndex: 10,
  },
  continueButton: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#414D54',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative'
  },
  activeGradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  continueButtonGradient: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

export default WorkoutSurvey2Screen;

