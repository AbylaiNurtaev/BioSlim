import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import OptionCard from '../components/OptionCard';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const WorkoutsScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selected, setSelected] = useState(userData.workoutsPerWeek);

  const options = [
    { 
      value: '0', 
      label: t('workoutActivity.none'), 
      emoji: '🛋️',
      description: t('workoutActivity.noneDesc'),
      color: '#94a3b8',
    },
    { 
      value: '1-2', 
      label: t('workoutActivity.low'), 
      emoji: '💪',
      description: t('workoutActivity.lowDesc'),
      color: '#06b6d4',
    },
    { 
      value: '3-4', 
      label: t('workoutActivity.medium'), 
      emoji: '🏃',
      description: t('workoutActivity.mediumDesc'),
      color: '#10b981',
    },
    { 
      value: '5+', 
      label: t('workoutActivity.high'), 
      emoji: '🏋️',
      description: t('workoutActivity.highDesc'),
      color: '#f59e0b',
    },
  ];

  const handleSelect = (value) => {
    setSelected(value);
    updateUserData('workoutsPerWeek', value);
    
    // Маппинг на activityLevel для API
    let activityLevel = 'низкий';
    if (value === '1-2') activityLevel = 'средний';
    else if (value === '3-4') activityLevel = 'высокий';
    else if (value === '5+') activityLevel = 'очень высокий';
    
    updateUserData('activityLevel', activityLevel);
    
    setTimeout(() => {
      navigation.navigate('Source');
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={3}
        totalSteps={10}
      />
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{t('workoutActivity.title')}</Text>
          <Text style={styles.subtitle}>
            {t('workoutActivity.subtitle')}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {options.map((option) => (
            <OptionCard
              key={option.value}
              title={option.label}
              emoji={option.emoji}
              description={option.description}
              color={option.color}
              selected={selected === option.value}
              onPress={() => handleSelect(option.value)}
            />
          ))}
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            {t('workoutActivity.info')}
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
  optionsContainer: {
    marginBottom: 20,
  },
  infoContainer: {
    padding: 16,
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  infoText: {
    fontSize: 14,
    color: '#92400e',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default WorkoutsScreen;

