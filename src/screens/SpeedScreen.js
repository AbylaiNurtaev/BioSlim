import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import SpeedSelector from '../components/SpeedSelector';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const SpeedScreen = ({ navigation }) => {
  const { userData, updateUserData, googleAuthData } = useOnboarding();
  const { t } = useLanguage();
  const [selected, setSelected] = useState(userData.speed);

  const goalType = userData.goal; // 'lose', 'gain', or 'maintain'

  const speeds = [
    {
      value: 'slow',
      label: t('speed.slow'),
      subtitle: t('speed.slowSubtitle'),
      emoji: '🐢',
      weeklyChange: t('speed.slowChange'),
      duration: t('speed.weekly'),
      color: '#10b981',
    },
    {
      value: 'moderate',
      label: t('speed.moderate'),
      subtitle: t('speed.moderateSubtitle'),
      emoji: '🚶',
      weeklyChange: t('speed.moderateChange'),
      duration: t('speed.weekly'),
      color: '#f59e0b',
    },
    {
      value: 'fast',
      label: t('speed.fast'),
      subtitle: t('speed.fastSubtitle'),
      emoji: '🏃',
      weeklyChange: t('speed.fastChange'),
      duration: t('speed.weekly'),
      color: '#ef4444',
    },
  ];

  const handleSelect = (value) => {
    setSelected(value);
    updateUserData('speed', value);
    setTimeout(() => {
      // Плавный переходный экран с анимацией, затем он сам перейдет на Diet
      navigation.navigate('SpeedGraph');
    }, 400);
  };

  const getGoalInfo = () => {
    if (goalType === 'lose' || goalType === 'похудение') {
      return {
        title: t('speed.titleLose'),
        subtitle: t('speed.subtitleLose'),
        icon: '🔥',
        tip: t('speed.tipLose'),
      };
    } else if (goalType === 'gain' || goalType === 'набор массы') {
      return {
        title: t('speed.titleGain'),
        subtitle: t('speed.subtitleGain'),
        icon: '💪',
        tip: t('speed.tipGain'),
      };
    } else {
      return {
        title: t('speed.titleMaintain'),
        subtitle: t('speed.subtitleMaintain'),
        icon: '⚖️',
        tip: t('speed.tipMaintain'),
      };
    }
  };

  const goalInfo = getGoalInfo();

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={8}
        totalSteps={10}
      />
      
      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={styles.emoji}>{goalInfo.icon}</Text>
          <Text style={styles.title}>{goalInfo.title}</Text>
          <Text style={styles.subtitle}>{goalInfo.subtitle}</Text>
        </View>

        <SpeedSelector
          options={speeds}
          selected={selected}
          onSelect={handleSelect}
          goalType={goalType}
        />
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
    paddingBottom: 20,
  },
  headerContainer: {
    marginTop: 24,
    marginBottom: 24,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
    textAlign: 'center',
  },
  recommendationBox: {
    marginTop: 24,
    marginBottom: 20,
    backgroundColor: '#eff6ff',
    borderRadius: 20,
    padding: 20,
    borderWidth: 2,
    borderColor: '#dbeafe',
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  recommendationIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e40af',
  },
  recommendationText: {
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#f0f9ff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },
});

export default SpeedScreen;

