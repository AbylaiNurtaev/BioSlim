import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const GoalScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selected, setSelected] = useState(userData.goal);

  // Определяем пол пользователя для выбора цвета
  const gender = userData.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  const accentColor = isMale ? '#F97316' : '#EC4899'; // Оранжевый для мужчин, розовый для женщин

  const goals = [
    {
      value: 'lose',
      title: t('goal.lose'),
    },
    {
      value: 'gain',
      title: t('goal.gain'),
    },
    {
      value: 'maintain',
      title: t('goal.maintain'),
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
        navigation.navigate('ActivityLevel');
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
        totalSteps={9}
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
          {goals.map((goal) => {
            const isSelected = selected === goal.value;
            return (
              <TouchableOpacity
                key={goal.value}
                style={[
                  styles.goalItem,
                  isSelected && [styles.goalItemSelected, { backgroundColor: accentColor, borderColor: accentColor }]
                ]}
                onPress={() => handleSelect(goal.value)}
                activeOpacity={0.7}
              >
                <View style={styles.goalContent}>
                  <View style={[
                    styles.checkbox,
                    isSelected && [styles.checkboxSelected, { borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' }]
                  ]}>
                    {isSelected && <View style={[styles.checkboxInner, { backgroundColor: accentColor }]} />}
                  </View>
                  <Text style={[
                    styles.goalTitle,
                    isSelected && styles.goalTitleSelected
                  ]}>
                    {goal.title}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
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
    marginTop: 32,
    gap: 12,
  },
  goalItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  goalItemSelected: {
    // Цвет будет задаваться динамически через inline стиль
  },
  goalContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    backgroundColor: '#FFFFFF',
  },
  checkboxSelected: {
    // Цвет будет задаваться динамически через inline стиль
  },
  checkboxInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    // Цвет будет задаваться динамически через inline стиль
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  goalTitleSelected: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default GoalScreen;

