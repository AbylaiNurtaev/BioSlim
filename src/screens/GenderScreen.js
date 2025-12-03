import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import GenderCard from '../components/GenderCard';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

// Используем PNG изображения через require
const manBg = require('../../assets/man.png');
const womanBg = require('../../assets/woman.png');

const GenderScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selectedGender, setSelectedGender] = useState(userData.gender);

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
        contentContainerStyle={styles.scrollContent}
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
          />
          
          <GenderCard
            title={t('gender.female')}
            subtitle={t('gender.femaleSubtitle')}
            emoji="✨"
            gradient={['#ec4899', '#db2777']}
            image={womanBg}
            selected={selectedGender === 'female'}
            onPress={() => handleSelect('female')}
          />
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            {t('gender.info')}
          </Text>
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
    marginBottom: 32 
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
  },
  infoContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f0f9ff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  infoText: {
    fontSize: 14,
    color: '#1e40af',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default GenderScreen;
