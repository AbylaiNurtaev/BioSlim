import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { apiService } from '../services/api';

const ResultsScreen = ({ navigation }) => {
  const { userData, authToken, googleAuthData, registerWithGoogle, registerWithApple } = useOnboarding();
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);

  // Простой расчет калорий (можно улучшить формулой Mifflin-St Jeor)
  const calculateCalories = () => {
    const weight = parseFloat(userData.weight) || 70;
    const height = parseFloat(userData.height) || 170;
    const baseCalories = userData.gender === 'male' ? 2500 : 2000;
    
    let targetCalories = baseCalories;
    
    if (userData.goal === 'lose') {
      targetCalories -= 500;
    } else if (userData.goal === 'gain') {
      targetCalories += 500;
    }
    
    if (userData.speed === 'slow') {
      targetCalories += 200;
    } else if (userData.speed === 'fast') {
      targetCalories -= 200;
    }
    
    return Math.round(targetCalories);
  };

  const handleContinue = async () => {
    setIsLoading(true);

    try {
      // Проверяем, есть ли данные Google или Apple для регистрации
      if (googleAuthData) {
        // Определяем провайдера (Google или Apple)
        const provider = googleAuthData.provider || 'google'; // По умолчанию Google для обратной совместимости
        
        if (provider === 'apple') {
          // Регистрация через Apple после опроса
          console.log('📝 Registering with Apple after onboarding...');
          const result = await registerWithApple();
          
          setIsLoading(false);
          
          if (result.success) {
            // Переход на главный экран приложения
            navigation.reset({
              index: 0,
              routes: [{ name: 'Main' }],
            });
          } else {
            Alert.alert('Ошибка', result.error || 'Не удалось зарегистрироваться через Apple');
          }
          return;
        } else {
          // Регистрация через Google после опроса
          console.log('📝 Registering with Google after onboarding...');
          const result = await registerWithGoogle();
          
          setIsLoading(false);
          
          if (result.success) {
            // Переход на главный экран приложения
            navigation.reset({
              index: 0,
              routes: [{ name: 'Main' }],
            });
          } else {
            Alert.alert('Ошибка', result.error || 'Не удалось зарегистрироваться через Google');
          }
          return;
        }
      }

      // Проверяем, авторизован ли пользователь
      if (authToken) {
        // Пользователь уже зарегистрирован, обновляем профиль с данными опроса
        const profileData = {
          name: userData.name,
          gender: userData.gender,
          activityLevel: userData.activityLevel,
          referralSource: userData.referralSource,
          height: userData.height,
          weight: userData.weight,
          goal: userData.goal,
          targetWeight: userData.targetWeight,
          dietType: userData.dietType,
          weightFluctuation: userData.weightFluctuation,
        };

        // Удаляем пустые поля
        Object.keys(profileData).forEach(key => {
          if (!profileData[key]) {
            delete profileData[key];
          }
        });

        apiService.updateProfile(authToken, profileData)
          .then(response => {
            setIsLoading(false);
            if (response.success) {
              // Переход на главный экран приложения
              navigation.reset({
                index: 0,
                routes: [{ name: 'Main' }],
              });
            } else {
              // Переход на главный экран даже если обновление профиля не удалось
              navigation.reset({
                index: 0,
                routes: [{ name: 'Main' }],
              });
            }
          })
          .catch(error => {
            setIsLoading(false);
            // Переход на главный экран даже при ошибке
            navigation.reset({
              index: 0,
              routes: [{ name: 'Main' }],
            });
          });
      } else {
        // Пользователь не авторизован - данные опроса сохранены в контексте
        // Переходим к регистрации, где они автоматически будут отправлены
        setIsLoading(false);
        navigation.navigate('SignUp');
      }
    } catch (error) {
      setIsLoading(false);
      console.error('Error in handleContinue:', error);
      Alert.alert('Ошибка', 'Произошла ошибка при обработке данных');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerContainer}>
          <Text style={styles.emoji}>🎉</Text>
          <Text style={styles.title}>{t('results.title')}</Text>
          <Text style={styles.subtitle}>{t('results.subtitle')}</Text>
        </View>

        <View style={styles.resultCard}>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>{t('results.currentWeight')}</Text>
            <Text style={styles.resultValue}>{userData.weight} {t('results.weightUnit')}</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>{t('results.targetWeight')}</Text>
            <Text style={styles.resultValue}>{userData.targetWeight || userData.weight} {t('results.weightUnit')}</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>{t('results.dailyCalories')}</Text>
            <Text style={styles.resultValue}>{calculateCalories()} {t('results.kcalUnit')}</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>{t('results.workoutsPerWeek')}</Text>
            <Text style={styles.resultValue}>{userData.workoutsPerWeek || '0'}</Text>
          </View>
        </View>

        <View style={styles.successStoriesContainer}>
          <Text style={styles.successTitle}>{t('results.successStories')}</Text>
          <View style={styles.successCard}>
            <Text style={styles.successText}>
              {t('results.story1')}
            </Text>
            <Text style={styles.successAuthor}>{t('results.author1')}</Text>
          </View>
          
          <View style={styles.successCard}>
            <Text style={styles.successText}>
              {t('results.story2')}
            </Text>
            <Text style={styles.successAuthor}>{t('results.author2')}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.button, isLoading && styles.buttonDisabled]} 
          onPress={handleContinue}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.buttonText}>
              {authToken ? t('results.saveContinue') : t('results.continueRegister')}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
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
    paddingBottom: 40,
  },
  headerContainer: {
    marginTop: 40,
    marginBottom: 32,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  resultCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    padding: 24,
    marginBottom: 32,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  resultLabel: {
    fontSize: 16,
    color: COLORS.text,
  },
  resultValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  successStoriesContainer: {
    marginBottom: 32,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  successCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  successText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 12,
  },
  successAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  button: {
    backgroundColor: COLORS.primary,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default ResultsScreen;

