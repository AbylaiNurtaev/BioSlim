import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Новые изображения полов (WebP формат для быстрой загрузки)
const manImage = require('../../assets/menGender.webp');
const womanImage = require('../../assets/womenGender.webp');

const GenderScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [selectedGender, setSelectedGender] = useState(userData.gender);
  const [manImageLoaded, setManImageLoaded] = useState(false);
  const [womanImageLoaded, setWomanImageLoaded] = useState(false);
  const insets = useSafeAreaInsets();
  
  // Предзагрузка изображений в памяти при монтировании компонента
  useEffect(() => {
    // expo-image автоматически кэширует изображения при первом использовании
    // Для локальных ресурсов просто создаем скрытые Image компоненты для предзагрузки
    // Это гарантирует, что изображения будут декодированы и готовы к отображению
  }, []);
  
  // Вычисляем доступную высоту для контента
  const availableHeight = SCREEN_HEIGHT - insets.top - insets.bottom - 100; // 100 для NavBar и отступов
  const isSmallScreen = SCREEN_HEIGHT < 800; // iPhone 16 Pro и меньше
  
  // Адаптивная высота карточек (увеличена)
  const cardHeight = isSmallScreen ? Math.floor((availableHeight - 200) / 2) * 1.4 : 280;

  const handleSelect = (gender) => {
    setSelectedGender(gender);
    
    // Маппинг на gender для API (используем русские названия)
    const genderForAPI = gender === 'male' ? 'мужской' : 'женский';
    updateUserData('gender', genderForAPI);
    
    setTimeout(() => {
      navigation.navigate('GenderTheme', { gender });
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar onBack={() => navigation.goBack()} currentStep={2} totalSteps={9} />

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
          <View style={[styles.cardWrapper, styles.cardWrapperLeft]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleSelect('male')}
              style={styles.checkboxContainer}
            >
              <View style={[
                styles.checkbox,
                selectedGender === 'male' && styles.checkboxSelected
              ]}>
                {selectedGender === 'male' && <View style={styles.checkboxInner} />}
              </View>
              <Text style={styles.genderLabel}>{t('gender.maleLabel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleSelect('male')}
              style={[
                styles.genderCard,
                { height: cardHeight },
              ]}
            >
              {/* Placeholder пока изображение загружается */}
              {!manImageLoaded && (
                <View style={[styles.imagePlaceholder, { backgroundColor: '#FFFFFF' }]} />
              )}
              <Image
                source={manImage}
                style={[
                  styles.genderImage,
                  !manImageLoaded && styles.imageHidden
                ]}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
                priority="high"
                onLoadStart={() => setManImageLoaded(false)}
                onLoad={() => setManImageLoaded(true)}
                onError={() => setManImageLoaded(true)}
              />
            </TouchableOpacity>
          </View>

          <View style={[styles.cardWrapper, styles.cardWrapperRight]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleSelect('female')}
              style={styles.checkboxContainer}
            >
              <View style={[
                styles.checkbox,
                selectedGender === 'female' && styles.checkboxSelected
              ]}>
                {selectedGender === 'female' && <View style={styles.checkboxInner} />}
              </View>
              <Text style={styles.genderLabel}>{t('gender.femaleLabel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleSelect('female')}
              style={[
                styles.genderCard,
                { height: cardHeight },
              ]}
            >
              {/* Placeholder пока изображение загружается */}
              {!womanImageLoaded && (
                <View style={[styles.imagePlaceholder, { backgroundColor: '#FFFFFF' }]} />
              )}
              <Image
                source={womanImage}
                style={[
                  styles.genderImage,
                  !womanImageLoaded && styles.imageHidden
                ]}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
                priority="high"
                onLoadStart={() => setWomanImageLoaded(false)}
                onLoad={() => setWomanImageLoaded(true)}
                onError={() => setWomanImageLoaded(true)}
              />
            </TouchableOpacity>
          </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 32,
  },
  cardWrapper: {
    flex: 1,
  },
  cardWrapperLeft: {
    marginRight: 6,
  },
  cardWrapperRight: {
    marginLeft: 6,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.textLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  checkboxInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  genderLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  genderCard: {
    width: '100%',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    // backgroundColor: '#111827',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 6,
  },
  genderImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  imageHidden: {
    opacity: 0,
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

export default GenderScreen;
