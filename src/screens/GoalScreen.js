import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import GoalCard from '../components/GoalCard';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const GoalScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selected, setSelected] = useState(userData.goal);

  const goals = [
    {
      value: 'lose',
      title: t('goal.lose'),
      description: t('goal.loseDesc'),
      emoji: '🔥',
      gradient: ['#f43f5e', '#dc2626'],
      benefits: [
        t('goal.loseBenefit1'),
        t('goal.loseBenefit2'),
        t('goal.loseBenefit3'),
      ],
    },
    {
      value: 'gain',
      title: t('goal.gain'),
      description: t('goal.gainDesc'),
      emoji: '💪',
      gradient: ['#3b82f6', '#1d4ed8'],
      benefits: [
        t('goal.gainBenefit1'),
        t('goal.gainBenefit2'),
        t('goal.gainBenefit3'),
      ],
    },
    {
      value: 'maintain',
      title: t('goal.maintain'),
      description: t('goal.maintainDesc'),
      emoji: '⚖️',
      gradient: ['#10b981', '#059669'],
      benefits: [
        t('goal.maintainBenefit1'),
        t('goal.maintainBenefit2'),
        t('goal.maintainBenefit3'),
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
          <Text style={styles.title}>{t('goal.title')}</Text>
          <Text style={styles.subtitle}>
            {t('goal.subtitle')}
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
            {t('goal.info')}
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

