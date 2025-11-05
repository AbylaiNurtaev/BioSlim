import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import GoalCard from '../components/GoalCard';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';

const GoalScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const [selected, setSelected] = useState(userData.goal);

  const goals = [
    {
      value: 'lose',
      title: 'Похудеть',
      description: 'Снизить процент жира',
      emoji: '🔥',
      gradient: ['#f43f5e', '#dc2626'],
      benefits: [
        'Дефицит калорий',
        'Жиросжигающие тренировки',
        'Контроль макронутриентов',
      ],
    },
    {
      value: 'gain',
      title: 'Набрать массу',
      description: 'Увеличить мышечную массу',
      emoji: '💪',
      gradient: ['#3b82f6', '#1d4ed8'],
      benefits: [
        'Профицит калорий',
        'Силовые тренировки',
        'Увеличение белка',
      ],
    },
    {
      value: 'maintain',
      title: 'Поддерживать форму',
      description: 'Сохранить текущий вес',
      emoji: '⚖️',
      gradient: ['#10b981', '#059669'],
      benefits: [
        'Баланс калорий',
        'Регулярные тренировки',
        'Здоровое питание',
      ],
    },
  ];

  const handleSelect = (value) => {
    setSelected(value);
    updateUserData('goal', value);
    
    // Маппинг на goal для API (используем русские названия по документации)
    let goalForAPI = 'поддержание веса';
    if (value === 'lose') goalForAPI = 'похудение';
    else if (value === 'gain') goalForAPI = 'набор массы';
    
    // Обновляем с правильным именем для API
    updateUserData('goal', goalForAPI);
    
    setTimeout(() => {
      if (value === 'maintain') {
        navigation.navigate('Speed');
      } else {
        navigation.navigate('TargetWeight');
      }
    }, 500);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={6}
        totalSteps={10}
      />
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Ваша главная цель</Text>
          <Text style={styles.subtitle}>
            Выберите направление для персонализированной программы
          </Text>
        </View>

        <View style={styles.goalsContainer}>
          {goals.map((goal) => (
            <GoalCard
              key={goal.value}
              title={goal.title}
              description={goal.description}
              emoji={goal.emoji}
              gradient={goal.gradient}
              benefits={goal.benefits}
              selected={selected === goal.value}
              onPress={() => handleSelect(goal.value)}
            />
          ))}
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            Не беспокойтесь! Вы сможете изменить цель в любой момент в настройках
          </Text>
        </View>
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
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  headerContainer: {
    marginTop: 32,
    marginBottom: 32,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
  },
  goalsContainer: {
    marginBottom: 20,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#92400e',
    lineHeight: 20,
  },
});

export default GoalScreen;

