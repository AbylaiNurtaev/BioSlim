import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  Alert,
  Vibration,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { COLORS } from '../constants/colors';
import { apiService } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface BodyTransformScreenProps {
  navigation: any;
  route?: any;
}

const ITEM_WIDTH = 44;
const SLIDER_PADDING = SCREEN_WIDTH / 2 - ITEM_WIDTH / 2;

const BodyTransformScreen = ({ navigation, route }: BodyTransformScreenProps) => {
  const { authToken, userProfile } = useOnboarding();
  const { t } = useLanguage();
  const currentWeight = route?.params?.currentWeight || 70;
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [targetWeight, setTargetWeight] = useState(currentWeight);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const lastVibratedWeight = useRef(currentWeight);
  const skeletonAnim = useRef(new Animated.Value(0)).current;

  const getWeightLimits = (weight: number) => {
    if (weight >= 100) {
      return { min: Math.max(weight - 40, 50), max: weight + 20 };
    } else if (weight >= 70) {
      return { min: Math.max(weight - 25, 50), max: weight + 15 };
    } else if (weight >= 60) {
      return { min: Math.max(weight - 15, 45), max: weight + 15 };
    } else {
      return { min: Math.max(weight - 10, 40), max: weight + 10 };
    }
  };

  const limits = getWeightLimits(currentWeight);
  const weightDelta = targetWeight - currentWeight;

  const processImage = async (uri: string) => {
    try {
      // Изменяем размер и принудительно конвертируем в JPEG,
      // сохраняя оригинальное соотношение сторон.
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [
          { resize: { width: 1000 } } // Изменяем ширину, высота будет пропорциональной
        ],
        { 
          compress: 0.9,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      if (!manipResult.base64) {
          Alert.alert(t('bodyTransform.error'), t('bodyTransform.errorBase64'));
          return null;
      }

      return {
          uri: manipResult.uri,
          base64: `data:image/jpeg;base64,${manipResult.base64}`
      };

    } catch (error) {
      console.error('Error processing image:', error);
      Alert.alert(t('bodyTransform.error'), t('bodyTransform.errorProcessing'));
      return null;
    }
  };

  const handleImageSelection = async (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setIsLoading(true);
      const processed = await processImage(asset.uri);
      if (processed) {
        setSelectedImage(processed.uri);
        setImageUri(processed.base64);
      }
      setIsLoading(false);
    }
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert(t('bodyTransform.permissionRequired'), t('bodyTransform.permissionGallery'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false, // <-- ИСПРАВЛЕНИЕ 1: Отключаем обрезку ImagePicker
      quality: 1.0,
      exif: false,
      selectionLimit: 1,
    });

    handleImageSelection(result);
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert(t('bodyTransform.permissionRequired'), t('bodyTransform.permissionCamera'));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false, // <-- ИСПРАВЛЕНИЕ 2: Отключаем обрезку ImagePicker
      quality: 1.0,
      exif: false,
    });

    handleImageSelection(result);
  };

  const handleTransform = async () => {
    if (!selectedImage || !imageUri) {
      Alert.alert(t('bodyTransform.error'), t('bodyTransform.errorNoPhoto'));
      return;
    }

    if (Math.abs(weightDelta) < 1) {
      Alert.alert(t('bodyTransform.error'), t('bodyTransform.errorSameWeight'));
      return;
    }

    if (!authToken) {
      Alert.alert(t('bodyTransform.error'), t('bodyTransform.errorNoAuth'));
      return;
    }

    setIsLoading(true);
    setIsGenerating(true);

    // Запускаем анимацию skeleton
    Animated.loop(
      Animated.sequence([
        Animated.timing(skeletonAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(skeletonAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    try {
      console.log('Body Transform API Request (/body/transform)');
      console.log('Weight Delta:', weightDelta);

      // Конвертируем URI в base64
      // Для React Native используем XMLHttpRequest для локальных файлов
      let base64data = '';
      
      if (imageUri.startsWith('http://') || imageUri.startsWith('https://')) {
        // Для удаленных URL используем fetch
        const response = await fetch(imageUri);
        const blob = await response.blob();
        base64data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve(reader.result as string);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        // Для локальных URI используем XMLHttpRequest
        base64data = await new Promise<string>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.onload = () => {
            const reader = new FileReader();
            reader.onloadend = () => {
              resolve(reader.result as string);
            };
            reader.onerror = reject;
            reader.readAsDataURL(xhr.response);
          };
          xhr.onerror = () => reject(new Error('Failed to load image'));
          xhr.open('GET', imageUri);
          xhr.responseType = 'blob';
          xhr.send();
        });
      }

      // Извлекаем чистый base64 (без префикса data:image/...;base64,)
      // Согласно документации API можно отправлять с префиксом или без
      // Но если сервер ругается, пробуем без префикса
      let base64ToSend = base64data;
      if (base64data.includes('base64,')) {
        // Извлекаем только base64 часть после "base64,"
        base64ToSend = base64data.split('base64,')[1];
      }

      console.log('Base64 data length (full):', base64data.length);
      console.log('Base64 data length (clean):', base64ToSend.length);
      console.log('Base64 preview:', base64ToSend.substring(0, 50));
      console.log('Has data: prefix in original:', base64data.startsWith('data:'));

      // Отправляем БЕЗ префикса (только чистый base64)
      // Если сервер требует с префиксом, можно вернуть base64data
      const apiResult = await apiService.transformBody(authToken, {
        imageBase64: base64ToSend, // Отправляем только чистый base64
        currentWeight,
        weightDelta,
        style: 'реалистичная фотография, мягкий свет',
      });

      console.log('Body Transform API Response:', apiResult);

      // Проверяем, что с бэка реально пришло изображение
      if (apiResult.success && apiResult.data && apiResult.data.data) {
        setIsGenerating(false);
        navigation.navigate('BodyTransformResult', {
          originalImage: selectedImage,
          transformedImage: apiResult.data.data,
          currentWeight,
          targetWeight,
          weightDelta: apiResult.data.meta.deltaKg,
          direction: apiResult.data.meta.direction,
        });
      } else {
        console.warn('Body transform: no image in response or request failed', apiResult);

        Alert.alert(t('bodyTransform.photoNotSuitable'), t('bodyTransform.photoNotSuitableText'));
      }
    } catch (error: any) {
      console.error('Transform error:', error);
      Alert.alert(t('bodyTransform.photoNotSuitable'), t('bodyTransform.photoNotSuitableError'));
    } finally {
      setIsLoading(false);
      setIsGenerating(false);
      skeletonAnim.stopAnimation();
    }
  };

  const generateWeightMarks = () => {
    const marks = [];
    for (let i = limits.min; i <= limits.max; i += 1) {
      marks.push(i);
    }
    return marks;
  };

  const weightMarks = generateWeightMarks();
  const currentIndex = weightMarks.indexOf(currentWeight);

  useEffect(() => {
    if (currentIndex >= 0) {
      requestAnimationFrame(() => {
        scrollViewRef.current?.scrollTo({
          x: currentIndex * ITEM_WIDTH,
          animated: false,
        });
      });
    }
  }, [currentIndex]);

  const handleWheelScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / ITEM_WIDTH);
    const clampedIndex = Math.max(0, Math.min(weightMarks.length - 1, index));
    const newWeight = weightMarks[clampedIndex];

    if (newWeight !== targetWeight) {
      setTargetWeight(newWeight);
      if (newWeight !== lastVibratedWeight.current) {
        Vibration.vibrate(8);
        lastVibratedWeight.current = newWeight;
      }
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('bodyTransform.title')}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('bodyTransform.mainTitle')}</Text>
        <Text style={styles.subtitle}>
          {t('bodyTransform.subtitle')}
        </Text>

        {/* Фото */}
        <View style={styles.imageSection}>
          {selectedImage ? (
            <View style={styles.imageContainer}>
              {isGenerating ? (
                <View style={styles.skeletonContainer}>
                  <Animated.View
                    style={[
                      styles.skeletonImage,
                      {
                        opacity: skeletonAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.3, 0.7],
                        }),
                      },
                    ]}
                  />
                  <View style={styles.generatingOverlay}>
                    <ActivityIndicator size="large" color="#FFFFFF" />
                    <Text style={styles.generatingText}>{t('bodyTransform.generating')}</Text>
                  </View>
                </View>
              ) : (
                <>
                  <Image 
                    source={{ uri: selectedImage }} 
                    style={styles.previewImage} 
                    resizeMode="contain"
                  />
                  <TouchableOpacity
                    style={styles.changeImageButton}
                    onPress={() => {
                      setSelectedImage(null);
                      setImageUri(null);
                    }}
                    disabled={isGenerating}
                  >
                    <Text style={styles.changeImageText}>{t('bodyTransform.changePhoto')}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          ) : (
            <View style={styles.uploadButtons}>
              <TouchableOpacity style={styles.uploadButton} onPress={pickImage} disabled={isLoading || isGenerating}>
                <Text style={styles.uploadIcon}>📷</Text>
                <Text style={styles.uploadText}>{t('bodyTransform.uploadFromGallery')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.uploadButton} onPress={takePhoto} disabled={isLoading || isGenerating}>
                <Text style={styles.uploadIcon}>📸</Text>
                <Text style={styles.uploadText}>{t('bodyTransform.takePhoto')}</Text>
              </TouchableOpacity>
            </View>
          )}
          {isLoading && !isGenerating && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>{t('bodyTransform.processingImage')}</Text>
            </View>
          )}
        </View>

        {/* Рулетка выбора веса */}
        <View style={styles.wheelSection}>
          <Text style={styles.wheelLabel}>{t('bodyTransform.desiredWeight')}</Text>
          <View style={styles.wheelContainer}>
            <Text style={styles.targetWeightDisplay}>{targetWeight} кг</Text>
            {weightDelta !== 0 && (
              <Text style={[
                styles.deltaText,
                weightDelta > 0 ? styles.deltaPositive : styles.deltaNegative
              ]}>
                {weightDelta > 0 ? '+' : ''}{weightDelta} кг
              </Text>
            )}
          </View>

          {/* Слайдер-рулетка */}
          <View style={styles.sliderContainer}>
            <ScrollView
              ref={scrollViewRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sliderContent}
              snapToInterval={ITEM_WIDTH}
              decelerationRate="fast"
              onScroll={handleWheelScroll}
              scrollEventThrottle={16}
            >
              {weightMarks.map((weight) => {
                const isSelected = weight === targetWeight;
                const isCurrent = weight === currentWeight;
                return (
                  <View
                    key={weight}
                    style={styles.markContainer}
                  >
                    <View style={[
                      styles.mark,
                      isCurrent && styles.markCurrent,
                      isSelected && styles.markSelected,
                    ]} />
                    <Text style={[
                      styles.markText,
                      isSelected && styles.markTextSelected,
                    ]}>
                      {weight}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
            <View style={styles.centerIndicator} pointerEvents="none" />
          </View>

          {/* Подсказка */}
          <Text style={styles.rangeHint}>
            {t('bodyTransform.rangeHint').replace('{min}', limits.min.toString()).replace('{max}', limits.max.toString())}
          </Text>
        </View>

        {/* Кнопка трансформации */}
        <TouchableOpacity
          style={[styles.transformButton, (!selectedImage || weightDelta === 0 || isGenerating) && styles.transformButtonDisabled]}
          onPress={handleTransform}
          disabled={!selectedImage || weightDelta === 0 || isLoading || isGenerating}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={(!selectedImage || weightDelta === 0 || isGenerating) ? ['#9CA3AF', '#6B7280'] : ['#EB6C3E', '#EA580C']}
            style={styles.transformButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {isGenerating ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.transformButtonText}>
                {t('bodyTransform.createTransform')}
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

// ... (Стили остались без изменений)
const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 24,
      paddingVertical: 16,
    },
    backButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: '#F5F5F5',
      justifyContent: 'center',
      alignItems: 'center',
    },
    backButtonText: {
      fontSize: 24,
      color: COLORS.text,
      fontWeight: '300',
      lineHeight: 24,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: COLORS.text,
    },
    placeholder: {
      width: 36,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 24,
      paddingBottom: 40,
    },
    title: {
      fontSize: 36,
      fontWeight: '900',
      color: '#000000',
      marginBottom: 8,
      letterSpacing: -1,
      lineHeight: 42,
    },
    subtitle: {
      fontSize: 16,
      color: COLORS.textLight,
      marginBottom: 32,
      lineHeight: 24,
    },
    imageSection: {
      marginBottom: 32,
      position: 'relative', // Для позиционирования overlay
    },
    uploadButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    uploadButton: {
      flex: 1,
      backgroundColor: '#E8EDF3',
      borderRadius: 20,
      padding: 24,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 140,
    },
    uploadIcon: {
      fontSize: 48,
      marginBottom: 12,
    },
    uploadText: {
      fontSize: 14,
      fontWeight: '600',
      color: COLORS.text,
      textAlign: 'center',
    },
    imageContainer: {
      alignItems: 'center',
    },
    previewImage: {
      width: SCREEN_WIDTH - 48,
      height: (SCREEN_WIDTH - 48) * 1.33,
      borderRadius: 20,
      backgroundColor: '#E8EDF3',
    },
    changeImageButton: {
      marginTop: 16,
      paddingVertical: 12,
      paddingHorizontal: 24,
      backgroundColor: '#E8EDF3',
      borderRadius: 12,
    },
    changeImageText: {
      fontSize: 14,
      fontWeight: '600',
      color: COLORS.text,
    },
    wheelSection: {
      marginBottom: 32,
    },
    wheelLabel: {
      fontSize: 18,
      fontWeight: '700',
      color: COLORS.text,
      marginBottom: 16,
    },
    wheelContainer: {
      alignItems: 'center',
      marginBottom: 24,
    },
    targetWeightDisplay: {
      fontSize: 72,
      fontWeight: '900',
      color: '#000000',
      letterSpacing: -3,
      lineHeight: 72,
    },
    deltaText: {
      fontSize: 24,
      fontWeight: '700',
      marginTop: 8,
    },
    deltaPositive: {
      color: '#10B981',
    },
    deltaNegative: {
      color: '#EB6C3E',
    },
    sliderContainer: {
      height: 110,
      marginBottom: 16,
      position: 'relative',
    },
    sliderContent: {
      paddingHorizontal: SLIDER_PADDING,
      alignItems: 'center',
    },
    markContainer: {
      width: ITEM_WIDTH,
      alignItems: 'center',
      justifyContent: 'center',
    },
    mark: {
      width: 2,
      height: 24,
      backgroundColor: '#9CA3AF',
      marginBottom: 8,
    },
    markSelected: {
      height: 56,
      width: 4,
      backgroundColor: '#EB6C3E',
    },
    markCurrent: {
      backgroundColor: '#3B82F6',
      height: 30,
    },
    markText: {
      fontSize: 12,
      color: COLORS.textLight,
    },
    markTextSelected: {
      fontSize: 14,
      fontWeight: '700',
      color: '#EB6C3E',
    },
    centerIndicator: {
      position: 'absolute',
      top: 0,
      bottom: 26,
      width: 4,
      borderRadius: 2,
      backgroundColor: '#FFFFFF',
      left: '50%',
      marginLeft: -2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 4,
    },
    rangeHint: {
      fontSize: 14,
      color: COLORS.textLight,
      textAlign: 'center',
    },
    transformButton: {
      width: '100%',
      borderRadius: 20,
      overflow: 'hidden',
      shadowColor: '#EB6C3E',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 8,
    },
    transformButtonDisabled: {
      shadowOpacity: 0.1,
    },
    transformButtonGradient: {
      paddingVertical: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    transformButtonText: {
      fontSize: 18,
      fontWeight: '700',
      color: '#FFFFFF',
      letterSpacing: 0.5,
    },
    loadingOverlay: {
      position: 'absolute',
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(255, 255, 255, 0.8)',
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 20,
    },
    loadingText: {
      marginTop: 10,
      color: COLORS.text,
      fontSize: 16,
    },
    skeletonContainer: {
      width: SCREEN_WIDTH - 48,
      height: (SCREEN_WIDTH - 48) * 1.33,
      borderRadius: 20,
      backgroundColor: '#E8EDF3',
      position: 'relative',
      overflow: 'hidden',
    },
    skeletonImage: {
      width: '100%',
      height: '100%',
      borderRadius: 20,
      backgroundColor: '#E5E7EB',
    },
    generatingOverlay: {
      position: 'absolute',
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 20,
    },
    generatingText: {
      marginTop: 16,
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
  });
  
export default BodyTransformScreen;