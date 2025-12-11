import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import GoalCard from '../components/GoalCard';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const GoalScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selected, setSelected] = useState(userData.goal);
  
  // Определяем пол пользователя
  const gender = userData.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  const insets = useSafeAreaInsets();
  
  // Вычисляем доступную высоту для контента
  const availableHeight = SCREEN_HEIGHT - insets.top - insets.bottom - 180;
  const isSmallScreen = SCREEN_HEIGHT < 800;
  const isVerySmallScreen = SCREEN_HEIGHT < 700;
  
  // Адаптивная высота карточек для премиального дизайна
  let cardHeight = 220; // Базовая высота
  if (isVerySmallScreen) {
    cardHeight = Math.max(180, Math.floor((availableHeight - 200) / 3));
  } else if (isSmallScreen) {
    cardHeight = 200;
  }
  
  // Изображения в зависимости от пола
  const goalImages = {
    lose: isMale 
      ? require('../../assets/gym_men/abs.png')
      : require('../../assets/gym_women/legs-bg.jpg'),
    gain: isMale
      ? require('../../assets/gym_men/breasts.png')
      : require('../../assets/gym_women/shoulder-bg.jpg'),
    maintain: isMale
      ? require('../../assets/gym_men/hands.png')
      : require('../../assets/gym_women/popa-bg.png'),
  };

  const goals = [
    {
      value: 'lose',
      title: t('goal.lose'),
      description: t('goal.loseDesc'),
      emoji: '🔥',
      gradient: ['#f43f5e', '#dc2626'],
      image: goalImages.lose,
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
      image: goalImages.gain,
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
      image: goalImages.maintain,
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
          {goals.map((goal, index) => (
            <GoalCard
              key={goal.value}
              title={goal.title}
              description={goal.description}
              emoji={goal.emoji}
              gradient={goal.gradient}
              image={goal.image}
              benefits={goal.benefits}
              selected={selected === goal.value}
              onPress={() => handleSelect(goal.value)}
              cardHeight={cardHeight}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    marginTop: 24,
    marginBottom: 32,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 12,
    letterSpacing: -1,
    lineHeight: 42,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    color: '#6B7280',
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  goalsContainer: {
    marginBottom: 8,
    gap: 16,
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

