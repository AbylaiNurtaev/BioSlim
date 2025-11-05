import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import OptionCard from '../components/OptionCard';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';

const SourceScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const [selected, setSelected] = useState(userData.source);

  const options = [
    { 
      value: 'instagram', 
      label: 'Instagram', 
      icon: require('../../assets/icons/Instagram-Logo-Free-Pictures-png.png'),
      description: 'Социальная сеть',
      color: '#e4405f',
    },
    { 
      value: 'tiktok', 
      label: 'TikTok', 
      icon: require('../../assets/icons/tiktok.webp'),
      description: 'Короткие видео',
      color: '#000000',
    },
    { 
      value: 'youtube', 
      label: 'YouTube', 
      icon: require('../../assets/icons/youtube.png'),
      description: 'Видео платформа',
      color: '#ff0000',
    },
    { 
      value: 'friend', 
      label: 'От друзей', 
      emoji: '👥',
      description: 'Рекомендация',
      color: '#10b981',
    },
    { 
      value: 'search', 
      label: 'Поиск в Google', 
      icon: require('../../assets/icons/google.webp'),
      description: 'Поисковая система',
      color: '#4285f4',
    },
    { 
      value: 'other', 
      label: 'Другое', 
      emoji: '🌐',
      description: 'Другой источник',
      color: '#6b7280',
    },
  ];

  const handleSelect = (value) => {
    setSelected(value);
    updateUserData('source', value);
    
    // Маппинг на referralSource для API
    let referralSource = 'другое';
    if (value === 'instagram') referralSource = 'Instagram';
    else if (value === 'tiktok') referralSource = 'TikTok';
    else if (value === 'youtube') referralSource = 'YouTube';
    else if (value === 'friend') referralSource = 'друзья';
    else if (value === 'search') referralSource = 'Google';
    
    updateUserData('referralSource', referralSource);
    
    setTimeout(() => {
      navigation.navigate('HeightWeight');
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={4}
        totalSteps={10}
      />
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Откуда вы о нас узнали?</Text>
          <Text style={styles.subtitle}>
            Это поможет нам стать лучше для вас
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          {options.map((option) => (
            <OptionCard
              key={option.value}
              title={option.label}
              emoji={option.emoji}
              icon={option.icon}
              description={option.description}
              color={option.color}
              selected={selected === option.value}
              onPress={() => handleSelect(option.value)}
            />
          ))}
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            🙏 Спасибо за ваш отзыв! Мы ценим каждого пользователя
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
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  infoText: {
    fontSize: 14,
    color: '#166534',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default SourceScreen;

