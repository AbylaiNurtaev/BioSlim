import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, Animated, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { apiService, MealType } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { getMealTypeByTime, isValidMealType } from '../utils/mealType';
import { useLanguage } from '../context/LanguageContext';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Компонент сканирующей линии
const ScanningLine = () => {
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(translateY, {
          toValue: SCREEN_HEIGHT - 300,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 50,
          duration: 2500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <>
      <Animated.View
        style={[
          styles.scanLine,
          {
            transform: [{ translateY }],
          },
        ]}
      >
        <LinearGradient
          colors={['transparent', '#FFFFFF', '#FFFFFF', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.scanLineGradient}
        />
      </Animated.View>
      
      {/* Световой эффект */}
      <Animated.View
        style={[
          styles.scanGlow,
          {
            transform: [{ translateY }],
          },
        ]}
      />
    </>
  );
};

const AddMealScreen = ({ navigation, route }: any) => {
  const { authToken } = useOnboarding();
  const { t } = useLanguage();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const routeMealType = route?.params?.mealType;
  const mealType: MealType = isValidMealType(routeMealType) ? routeMealType : getMealTypeByTime();
  
  // Используем локальную дату вместо UTC для корректной работы в разных часовых поясах
  const getLocalDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const selectedDate = route?.params?.date || getLocalDateString();

  const requestPermissions = async (type: 'camera' | 'gallery') => {
    if (type === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('foodScanner.permissionRequired') as string, t('addMeal.permissionDesc') as string);
        return false;
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('foodScanner.permissionRequired') as string, t('addMeal.permissionDesc') as string);
        return false;
      }
    }
    return true;
  };

  const analyzeImage = async (imageUri: string) => {
    if (!authToken) {
      Alert.alert(t('foodAnalysis.error') as string, t('login.connectionError') as string);
      return;
    }

    setIsAnalyzing(true);

    try {
      // Для API - сильно сжимаем
      const manipResultForAPI = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ resize: { width: 600 } }],
        { compress: 0.4, format: ImageManipulator.SaveFormat.JPEG }
      );

      // Читаем файл и конвертируем в base64
      const response = await fetch(manipResultForAPI.uri);
      const blob = await response.blob();
      
      const reader = new FileReader();
      reader.onloadend = async () => {
        let base64data = reader.result as string;
        
        // Убираем префикс data:image/jpeg;base64, если есть
        if (base64data.includes('base64,')) {
          base64data = base64data.split('base64,')[1];
        }
        
        console.log('Image size (base64):', Math.round(base64data.length / 1024), 'KB');
        
        // Отправляем на анализ
        const result = await apiService.analyzeFoodImage(authToken, base64data, language as 'ru' | 'kz' | 'en');
        
        console.log('API Result:', result);
        
        setIsAnalyzing(false);

        if (result.success && result.data) {
          console.log('Food Analysis Data:', result.data);
          
          // result.data уже содержит { data: { foodAnalysis: {...} } }
          // Берем именно data.foodAnalysis
          const foodData = result.data.data || result.data;
          
          // Переходим на экран с результатами
          // Используем оригинальное изображение для отображения
          navigation.navigate('FoodAnalysis', {
            analysisData: foodData,
            imageUri: imageUri,
            mealType: mealType,
            date: selectedDate,
          });
        } else {
          Alert.alert(
            t('foodAnalysis.error') as string,
            result.error || (t('foodScanner.errorDesc') as string)
          );
        }
      };
      
      reader.readAsDataURL(blob);
    } catch (error: any) {
      setIsAnalyzing(false);
      Alert.alert(t('foodAnalysis.error') as string, t('foodScanner.errorDesc') as string);
      console.error('Image analysis error:', error);
    }
  };

  const handleTakePhoto = async () => {
    const hasPermission = await requestPermissions('camera');
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      setSelectedImage(imageUri);
      analyzeImage(imageUri);
    }
  };

  const handlePickImage = async () => {
    const hasPermission = await requestPermissions('gallery');
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      setSelectedImage(imageUri);
      analyzeImage(imageUri);
    }
  };

  if (isAnalyzing && selectedImage) {
    return (
      <View style={styles.scanContainer}>
        <Image 
          source={{ uri: selectedImage }} 
          style={styles.scanBackground}
          resizeMode="cover"
        />
        <View style={styles.scanOverlay}>
          <ScanningLine />
          <View style={styles.scanTextContainer}>
            <View style={styles.scanTextBadge}>
              <Text style={styles.scanTitle}>{t('addMeal.analyzing') as string}</Text>
              <Text style={styles.scanSubtitle}>{t('addMeal.analyzingSubtitle') as string}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackButton onPress={() => navigation.goBack()} />
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.emoji}>📸</Text>
          <Text style={styles.title}>{t('addMeal.title') as string}</Text>
          <Text style={styles.subtitle}>
            {t('addMeal.subtitle') as string}
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          <TouchableOpacity 
            style={styles.optionCard}
            onPress={handleTakePhoto}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#10B981', '#059669']}
              style={styles.optionGradient}
            >
              <View style={styles.optionIconContainer}>
                <Text style={styles.optionIcon}>📷</Text>
              </View>
              <Text style={styles.optionTitle}>{t('addMeal.takePhoto') as string}</Text>
              <Text style={styles.optionSubtitle}>
                {t('addMeal.takePhotoDesc') as string}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.optionCard}
            onPress={handlePickImage}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              style={styles.optionGradient}
            >
              <View style={styles.optionIconContainer}>
                <Text style={styles.optionIcon}>🖼️</Text>
              </View>
              <Text style={styles.optionTitle}>{t('addMeal.chooseFromGallery') as string}</Text>
              <Text style={styles.optionSubtitle}>
                {t('addMeal.chooseFromGalleryDesc') as string}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.manualCard}
            onPress={() => navigation.navigate('AddManualMeal', { mealType, date: selectedDate })}
            activeOpacity={0.8}
          >
            <Text style={styles.manualIcon}>✍️</Text>
            <View style={styles.manualInfo}>
              <Text style={styles.manualTitle}>{t('addMeal.manualEntry') as string}</Text>
              <Text style={styles.manualSubtitle}>{t('addMeal.manualEntryDesc') as string}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>{t('addMeal.tipsTitle') as string}</Text>
          <Text style={styles.tip}>• {t('addMeal.tip1') as string}</Text>
          <Text style={styles.tip}>• {t('addMeal.tip2') as string}</Text>
          <Text style={styles.tip}>• {t('addMeal.tip3') as string}</Text>
          <Text style={styles.tip}>• {t('addMeal.tip4') as string}</Text>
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
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  optionsContainer: {
    marginBottom: 24,
  },
  optionCard: {
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  optionGradient: {
    padding: 24,
    alignItems: 'center',
  },
  optionIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  optionIcon: {
    fontSize: 40,
  },
  optionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  optionSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  manualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  manualIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  manualInfo: {
    flex: 1,
  },
  manualTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  manualSubtitle: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  chevron: {
    fontSize: 28,
    color: COLORS.textLight,
    fontWeight: '600',
  },
  tipsCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 20,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  tip: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 22,
    marginBottom: 6,
  },
  scanContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  scanBackground: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  scanOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  scanLine: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 2,
    zIndex: 10,
  },
  scanLineGradient: {
    flex: 1,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 10,
  },
  scanGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: '#FFFFFF',
    opacity: 0.08,
    marginTop: -50,
  },
  scanTextContainer: {
    position: 'absolute',
    bottom: 80,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  scanTextBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 20,
    alignItems: 'center',
    backdropFilter: 'blur(10px)',
  },
  scanTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
  },
  scanSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
  },
});

export default AddMealScreen;

