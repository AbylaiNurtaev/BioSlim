import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import GenderCard from '../components/GenderCard';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';

// Используем PNG изображения через require
const manBg = require('../../assets/man.png');
const womanBg = require('../../assets/woman.png');

const GenderScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const [selectedGender, setSelectedGender] = useState(userData.gender);

  const handleSelect = (gender) => {
    setSelectedGender(gender);
    
    // Маппинг на gender для API (используем русские названия)
    const genderForAPI = gender === 'male' ? 'мужской' : 'женский';
    updateUserData('gender', genderForAPI);
    
    setTimeout(() => {
      navigation.navigate('Workouts');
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
          <Text style={styles.title}>Выберите ваш пол</Text>
          <Text style={styles.subtitle}>
            Это поможет нам составить персонализированную программу
          </Text>
        </View>

        <View style={styles.cardsContainer}>
          <GenderCard
            title="Мужской"
            subtitle="Программа для мужчин"
            emoji="💪"
            gradient={['#3b82f6', '#2563eb']}
            image={manBg}
            selected={selectedGender === 'male'}
            onPress={() => handleSelect('male')}
          />
          
          <GenderCard
            title="Женский"
            subtitle="Программа для женщин"
            emoji="✨"
            gradient={['#ec4899', '#db2777']}
            image={womanBg}
            selected={selectedGender === 'female'}
            onPress={() => handleSelect('female')}
          />
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            💡 Вы сможете изменить эти данные позже в настройках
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
