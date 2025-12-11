import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import GenderCard from '../components/GenderCard';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Используем изображения из gym_men и gym_women
const manBg = require('../../assets/gym_men/back.png');
const womanBg = require('../../assets/gym_women/back-bg.jpg');

const GenderScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selectedGender, setSelectedGender] = useState(userData.gender);
  const insets = useSafeAreaInsets();
  
  // Вычисляем доступную высоту для контента
  const availableHeight = SCREEN_HEIGHT - insets.top - insets.bottom - 100; // 100 для NavBar и отступов
  const isSmallScreen = SCREEN_HEIGHT < 800; // iPhone 16 Pro и меньше
  
  // Адаптивная высота карточек (уменьшена)
  const cardHeight = isSmallScreen ? Math.floor((availableHeight - 200) / 2) : 200;

  const handleSelect = (gender) => {
    setSelectedGender(gender);
    
    // Маппинг на gender для API (используем русские названия)
    const genderForAPI = gender === 'male' ? 'мужской' : 'женский';
    updateUserData('gender', genderForAPI);
    
    setTimeout(() => {
      navigation.navigate('Source');
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar onBack={() => navigation.goBack()} currentStep={2} totalSteps={10} />

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          isSmallScreen && styles.scrollContentSmall
        ]}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{t('gender.title')}</Text>
          <Text style={styles.subtitle}>
            {t('gender.subtitle')}
          </Text>
        </View>

        <View style={styles.cardsContainer}>
          <GenderCard
            title={t('gender.male')}
            subtitle={t('gender.maleSubtitle')}
            emoji="💪"
            gradient={['#3b82f6', '#2563eb']}
            image={manBg}
            selected={selectedGender === 'male'}
            onPress={() => handleSelect('male')}
            cardHeight={cardHeight}
          />
          
          <GenderCard
            title={t('gender.female')}
            subtitle={t('gender.femaleSubtitle')}
            emoji="✨"
            gradient={['#ec4899', '#db2777']}
            image={womanBg}
            selected={selectedGender === 'female'}
            onPress={() => handleSelect('female')}
            cardHeight={cardHeight}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: COLORS.background 
  },
  content: { 
    flex: 1 
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  headerContainer: { 
    marginTop: 32, 
    marginBottom: 24 
  },
  scrollContentSmall: {
    paddingBottom: 20,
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
  cardsContainer: {
    width: '100%',
    alignSelf: 'flex-start',
  },
});

export default GenderScreen;
