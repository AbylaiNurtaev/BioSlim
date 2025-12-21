import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const ActivityLevelScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selected, setSelected] = useState(userData.activityLevel);

  // Определяем пол пользователя для выбора цвета
  const gender = userData.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  const accentColor = isMale ? '#F97316' : '#EC4899'; // Оранжевый для мужчин, розовый для женщин

  const activityLevels = [
    {
      value: 'low',
      title: t('activityLevel.low'),
      description: t('activityLevel.lowDesc'),
    },
    {
      value: 'moderate',
      title: t('activityLevel.moderate'),
      description: t('activityLevel.moderateDesc'),
    },
    {
      value: 'high',
      title: t('activityLevel.high'),
      description: t('activityLevel.highDesc'),
    },
    {
      value: 'very-high',
      title: t('activityLevel.veryHigh'),
      description: t('activityLevel.veryHighDesc'),
    },
  ];

  const handleSelect = (value) => {
    setSelected(value);
    updateUserData('activityLevel', value);
    
    setTimeout(() => {
      navigation.navigate('Diet');
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={7}
        totalSteps={9}
      />
      
      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{t('activityLevel.title')}</Text>
          <Text style={styles.subtitle}>{t('activityLevel.subtitle')}</Text>
        </View>

        <View style={styles.optionsContainer}>
          {activityLevels.map((level) => {
            const isSelected = selected === level.value;
            return (
              <TouchableOpacity
                key={level.value}
                style={[
                  styles.optionItem,
                  isSelected && { backgroundColor: accentColor },
                ]}
                onPress={() => handleSelect(level.value)}
                activeOpacity={0.7}
              >
                <View style={styles.optionContent}>
                  <View style={styles.optionHeader}>
                    <View style={styles.checkboxContainer}>
                      {isSelected && <View style={styles.checkboxInner} />}
                    </View>
                    <Text
                      style={[
                        styles.optionTitle,
                        isSelected && styles.optionTitleSelected,
                      ]}
                    >
                      {level.title}
                    </Text>
                  </View>
                  {level.description && (
                    <Text
                      style={[
                        styles.optionDescription,
                        isSelected && styles.optionDescriptionSelected,
                      ]}
                    >
                      {level.description}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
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
  headerContainer: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
  },
  optionsContainer: {
    gap: 16,
  },
  optionItem: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 20,
    padding: 20,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  optionContent: {
    width: '100%',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  checkboxContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.text,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.text,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  optionTitleSelected: {
    color: '#FFFFFF',
  },
  optionDescription: {
    fontSize: 14,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 20,
    marginLeft: 36,
  },
  optionDescriptionSelected: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
});

export default ActivityLevelScreen;

