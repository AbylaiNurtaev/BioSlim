import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import DietCard from '../components/DietCard';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const DietScreen = ({ navigation }) => {
  const { userData, updateUserData, googleAuthData, registerWithGoogle, setIsNewUserInOnboarding } = useOnboarding();
  const { t } = useLanguage();
  const [selected, setSelected] = useState(userData.diet);
  const [isRegistering, setIsRegistering] = useState(false);

  const getDietTags = (dietKey) => {
    const tags = t(`diet.${dietKey}Tags`);
    return Array.isArray(tags) ? tags : [];
  };

  const diets = [
    {
      value: 'classic',
      title: t('diet.classic'),
      description: t('diet.classicDesc'),
      emoji: '🍽️',
      color: '#3b82f6',
      tags: getDietTags('classic'),
    },
    {
      value: 'vegetarian',
      title: t('diet.vegetarian'),
      description: t('diet.vegetarianDesc'),
      emoji: '🥗',
      color: '#10b981',
      tags: getDietTags('vegetarian'),
    },
    {
      value: 'vegan',
      title: t('diet.vegan'),
      description: t('diet.veganDesc'),
      emoji: '🌱',
      color: '#22c55e',
      tags: getDietTags('vegan'),
    },
    {
      value: 'keto',
      title: t('diet.keto'),
      description: t('diet.ketoDesc'),
      emoji: '🥑',
      color: '#8b5cf6',
      tags: getDietTags('keto'),
    },
    {
      value: 'paleo',
      title: t('diet.paleo'),
      description: t('diet.paleoDesc'),
      emoji: '🥩',
      color: '#f59e0b',
      tags: getDietTags('paleo'),
    },
    {
      value: 'mediterranean',
      title: t('diet.mediterranean'),
      description: t('diet.mediterraneanDesc'),
      emoji: '🐟',
      color: '#06b6d4',
      tags: getDietTags('mediterranean'),
    },
    {
      value: 'other',
      title: t('diet.other'),
      description: t('diet.otherDesc'),
      emoji: '🍴',
      color: '#6b7280',
      tags: getDietTags('other'),
    },
  ];

  const handleSelect = async (value) => {
    setSelected(value);
    updateUserData('diet', value);
    
    // Маппинг на dietType для API
    let dietType = 'другое';
    if (value === 'classic') dietType = 'всеядное';
    else if (value === 'vegetarian') dietType = 'вегетарианство';
    else if (value === 'vegan') dietType = 'веганство';
    else if (value === 'keto') dietType = 'кето';
    else if (value === 'paleo') dietType = 'палео';
    else if (value === 'mediterranean') dietType = 'средиземноморская';
    
    updateUserData('dietType', dietType);
    
    // Если пользователь уже вошел через Google, автоматически регистрируем после выбора диеты
    if (googleAuthData) {
      setIsRegistering(true);
      try {
        console.log('📝 Auto-registering with Google after completing onboarding...');
        const result = await registerWithGoogle();
        
        if (result.success) {
          // Сбрасываем флаг, чтобы App.js автоматически переключился на AuthenticatedStack
          setIsNewUserInOnboarding(false);
          // App.js автоматически переключится на AuthenticatedStack когда isNewUserInOnboarding = false
          // и isSignedIn = true, поэтому не нужно навигировать вручную
        } else {
          Alert.alert('Ошибка', result.error || 'Не удалось зарегистрироваться через Google');
          setIsRegistering(false);
        }
      } catch (error) {
        console.error('Registration error:', error);
        Alert.alert('Ошибка', error.message || 'Не удалось зарегистрироваться');
        setIsRegistering(false);
      }
      return;
    }
    
    // Если нет данных Google, переходим на выбор режима калорий
    setTimeout(() => {
      navigation.navigate('CaloriesMode');
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={9}
        totalSteps={10}
      />
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{t('diet.title')}</Text>
          <Text style={styles.subtitle}>
            {t('diet.subtitle')}
          </Text>
        </View>

        {isRegistering ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Регистрация...</Text>
          </View>
        ) : (
          <View style={styles.dietsContainer}>
            {diets.map((diet) => (
              <DietCard
                key={diet.value}
                title={diet.title}
                description={diet.description}
                emoji={diet.emoji}
                tags={diet.tags}
                color={diet.color}
                selected={selected === diet.value}
                onPress={() => handleSelect(diet.value)}
              />
            ))}
          </View>
        )}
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
  dietsContainer: {
    marginBottom: 20,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#166534',
    lineHeight: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textLight,
    fontWeight: '500',
  },
});

export default DietScreen;

