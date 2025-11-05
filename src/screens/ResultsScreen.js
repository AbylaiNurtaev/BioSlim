import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';
import { apiService } from '../services/api';

const ResultsScreen = ({ navigation }) => {
  const { userData, authToken } = useOnboarding();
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

  const handleContinue = () => {
    // Проверяем, авторизован ли пользователь
    if (authToken) {
      // Пользователь уже зарегистрирован, обновляем профиль с данными опроса
      setIsLoading(true);
      
      // Подготавливаем данные профиля для обновления
      const profileData = {
        name: userData.name,
        gender: userData.gender,
        activityLevel: userData.activityLevel,
        referralSource: userData.referralSource,
        height: userData.height,
        weight: userData.weight,
        goal: userData.goal,
        targetWeight: userData.targetWeight,
        speed: userData.speed,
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
            Alert.alert(
              'Отлично! 🎉',
              'Ваш профиль обновлен! Теперь мы можем предложить вам персонализированную программу.',
              [{ text: 'Начать', onPress: () => navigation.navigate('Welcome') }]
            );
          } else {
            Alert.alert(
              'Информация',
              'Данные сохранены локально. Вы можете начать использовать приложение!',
              [{ text: 'Начать', onPress: () => navigation.navigate('Welcome') }]
            );
          }
        })
        .catch(error => {
          setIsLoading(false);
          Alert.alert(
            'Информация',
            'Данные сохранены локально. Вы можете начать использовать приложение!',
            [{ text: 'Начать', onPress: () => navigation.navigate('Welcome') }]
          );
        });
    } else {
      // Пользователь не авторизован - данные опроса сохранены в контексте
      // Переходим к регистрации, где они автоматически будут отправлены
      navigation.navigate('Register');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerContainer}>
          <Text style={styles.emoji}>🎉</Text>
          <Text style={styles.title}>Ваш план готов!</Text>
          <Text style={styles.subtitle}>На основе ваших данных мы создали индивидуальный план</Text>
        </View>

        <View style={styles.resultCard}>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Ваш текущий вес</Text>
            <Text style={styles.resultValue}>{userData.weight} кг</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Целевой вес</Text>
            <Text style={styles.resultValue}>{userData.targetWeight || userData.weight} кг</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Дневная норма калорий</Text>
            <Text style={styles.resultValue}>{calculateCalories()} ккал</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Тренировки в неделю</Text>
            <Text style={styles.resultValue}>{userData.workoutsPerWeek || '0'}</Text>
          </View>
        </View>

        <View style={styles.successStoriesContainer}>
          <Text style={styles.successTitle}>Истории успеха наших пользователей</Text>
          <View style={styles.successCard}>
            <Text style={styles.successText}>
              "За 3 месяца я сбросил 12 кг и чувствую себя потрясающе! Приложение помогло мне контролировать калории и достичь своей цели." 
            </Text>
            <Text style={styles.successAuthor}>- Алексей, -12 кг</Text>
          </View>
          
          <View style={styles.successCard}>
            <Text style={styles.successText}>
              "Я всегда мечтала быть в форме. С этим приложением я набрала здоровый вес и мышечную массу!"
            </Text>
            <Text style={styles.successAuthor}>- Мария, +8 кг</Text>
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
              {authToken ? 'Сохранить и продолжить' : 'Продолжить к регистрации'}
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

