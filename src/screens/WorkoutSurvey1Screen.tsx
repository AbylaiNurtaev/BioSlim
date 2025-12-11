import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Linking, Alert, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../constants/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface WorkoutSurvey1ScreenProps {
  navigation: any;
  route?: any;
}

const WorkoutSurvey1Screen = ({ navigation, route }: WorkoutSurvey1ScreenProps) => {
  const [healthPermission, setHealthPermission] = useState<boolean | null>(null);
  const { t } = useLanguage();

  const navigateToNext = (permission: boolean) => {
    setHealthPermission(permission);
    
    // Если пришли со страницы заметок, возвращаемся туда после подключения
    if (route?.params?.fromNotes) {
      setTimeout(() => {
        const parentNavigator = navigation.getParent();
        if (parentNavigator) {
          parentNavigator.navigate('Main', { screen: 'Notes' });
        } else {
          navigation.navigate('Main', { screen: 'Notes' });
        }
      }, 400);
      return;
    }
    
    // Иначе продолжаем опрос для генерации тренировки
    setTimeout(() => {
      navigation.navigate('WorkoutSurvey2', {
        healthPermission: permission,
      });
    }, 400);
  };

  const handleRequestPermission = async () => {
    try {
      if (Platform.OS === 'ios') {
        // Для iOS используем HealthKit
        // Проверяем, доступен ли HealthKit
        try {
          // Пытаемся использовать react-native-health если установлен
          const Health = require('react-native-health').default;
          
          const permissions = {
            permissions: {
              read: [
                Health.Permissions.Steps,
                Health.Permissions.DistanceWalkingRunning,
                Health.Permissions.ActiveEnergyBurned,
                Health.Permissions.Workout,
              ],
              write: [
                Health.Permissions.Workout,
                Health.Permissions.ActiveEnergyBurned,
              ],
            },
          };

          const result = await Health.requestAuthorization(permissions);
          
          if (result) {
            navigateToNext(true);
          } else {
            navigateToNext(false);
          }
        } catch (healthError) {
          // Если react-native-health не установлен, открываем настройки Health
          console.log('HealthKit library not available, opening settings...');
          Alert.alert(
            t('workoutSurvey.health.alertTitle', 'Доступ к Apple Health'),
            t(
              'workoutSurvey.health.alertText',
              'Для подключения Apple Health необходимо разрешить доступ в настройках приложения. Открыть настройки?'
            ),
            [
              {
                text: t('workoutSurvey.health.alertCancel', 'Отмена'),
                style: 'cancel',
                onPress: () => navigateToNext(false),
              },
              {
                text: t('workoutSurvey.health.alertOpen', 'Открыть'),
                onPress: () => {
                  Linking.openSettings();
                  navigateToNext(false);
                },
              },
            ]
          );
        }
      } else {
        // Для Android или других платформ просто сохраняем выбор
        navigateToNext(true);
      }
    } catch (error) {
      console.error('Error requesting health permissions:', error);
      // В случае ошибки показываем сообщение и продолжаем
      Alert.alert(
        t('workoutSurvey.health.errorTitle', 'Ошибка'),
        t(
          'workoutSurvey.health.errorText',
          'Не удалось запросить доступ к Apple Health. Вы можете подключить его позже в настройках.'
        ),
        [{ text: 'OK', onPress: () => navigateToNext(false) }]
      );
    }
  };

  const handleSkip = () => {
    navigateToNext(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              // Всегда ведем на страницу заметок
              const parentNavigator = navigation.getParent();
              if (parentNavigator) {
                parentNavigator.navigate('Main', { screen: 'Notes' });
              } else {
                navigation.navigate('Main', { screen: 'Notes' });
              }
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </TouchableOpacity>
          <Image 
            source={require('../../assets/icons/apple_health.png')}
            style={styles.icon}
            resizeMode="contain"
          />
          <Text style={styles.title}>{t('workoutSurvey.health.title', 'Подключение к\nApple Health')}</Text>
          <Text style={styles.subtitle}>
            {t('workoutSurvey.health.subtitle', 'Синхронизация данных о тренировках и активности')}
          </Text>
        </View>

        <View style={styles.imageContainer}>
          <Image 
            source={require('../../assets/icons/aaple_health_cover.png')}
            style={styles.coverImage}
            resizeMode="contain"
          />
        </View>

        <View style={styles.optionsContainer}>
          <TouchableOpacity
            style={styles.allowButton}
            onPress={handleRequestPermission}
            activeOpacity={0.8}
          >
            <Text style={styles.allowButtonText}>{t('workoutSurvey.health.allow', 'Разрешить')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            activeOpacity={0.7}
          >
            <Text style={styles.skipButtonText}>{t('workoutSurvey.health.skip', 'Пропустить')}</Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    position: 'relative',
    width: '100%',
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  backButtonText: {
    fontSize: 24,
    color: COLORS.text,
    fontWeight: '300',
    lineHeight: 24,
  },
  icon: {
    width: 80,
    height: 80,
    marginTop: 60,
    marginBottom: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#000000',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -1,
    lineHeight: 42,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  imageContainer: {
    // marginVertical: 32,
    marginHorizontal: -24,
    width: SCREEN_WIDTH,
    overflow: 'hidden',
  },
  coverImage: {
    width: SCREEN_WIDTH,
    height: 250,
    borderRadius: 66,
  },
  optionsContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  allowButton: {
    width: '90%',
    backgroundColor: '#1F2937',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  allowButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  skipButton: {
    paddingVertical: 12,
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#9CA3AF',
  },
});

export default WorkoutSurvey1Screen;

