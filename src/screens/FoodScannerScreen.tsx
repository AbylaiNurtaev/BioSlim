import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Animated, Dimensions, Platform, InteractionManager } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

// Попытка импортировать useCameraDevice, если доступен
let useCameraDevice: ((position: 'back' | 'front') => any) | null = null;
try {
  const cameraModule = require('expo-camera');
  if (cameraModule.useCameraDevice) {
    useCameraDevice = cameraModule.useCameraDevice;
  }
} catch (e) {
  // useCameraDevice недоступен в этой версии
}
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Image, Edit3 } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { apiService, MealType } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { BlurView } from 'expo-blur';
import { getMealTypeByTime, isValidMealType } from '../utils/mealType';
import { useLanguage } from '../context/LanguageContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SCAN_FRAME_WIDTH = SCREEN_WIDTH * 0.95;
const SCAN_FRAME_HEIGHT = SCREEN_HEIGHT * 0.62;

interface ScannerCornerProps {
  position: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
  animated?: boolean;
}

// Премиальные мягкие уголки сканера
const CORNER_THICKNESS = 8;
const CORNER_LENGTH = 46;

const ScannerCorner = ({ position, animated = false }: ScannerCornerProps) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (animated) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [animated]);

  const cornerPlacement = {
    topLeft: { top: 0, left: 0 },
    topRight: { top: 0, right: 0 },
    bottomLeft: { bottom: 0, left: 0 },
    bottomRight: { bottom: 0, right: 0 },
  };

  const isTop = position === 'topLeft' || position === 'topRight';
  const isLeft = position === 'topLeft' || position === 'bottomLeft';
  const isRight = position === 'topRight' || position === 'bottomRight';
  const isBottom = position === 'bottomLeft' || position === 'bottomRight';

  const barCommon = {
    backgroundColor: '#FFFFFF',
    borderRadius: CORNER_THICKNESS * 1.5,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  } as const;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: CORNER_LENGTH,
          height: CORNER_LENGTH,
        },
        cornerPlacement[position],
        animated && { transform: [{ scale: scaleAnim }] },
      ]}
    >
      {/* Горизонтальная полоска */}
      <View
        style={[
          {
            position: 'absolute',
            width: CORNER_LENGTH,
            height: CORNER_THICKNESS,
            top: isTop ? 0 : undefined,
            bottom: isBottom ? 0 : undefined,
            left: 0,
            right: 0,
          },
          barCommon,
        ]}
      />
      {/* Вертикальная полоска */}
      <View
        style={[
          {
            position: 'absolute',
            width: CORNER_THICKNESS,
            height: CORNER_LENGTH,
            left: isLeft ? 0 : undefined,
            right: isRight ? 0 : undefined,
            top: 0,
            bottom: 0,
          },
          barCommon,
        ]}
      />
    </Animated.View>
  );
};

// Сканирующая линия
const ScanningLine = () => {
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const travel = Math.max(SCAN_FRAME_HEIGHT - 8, 0); // вся высота рамки
    Animated.loop(
      Animated.sequence([
        Animated.timing(translateY, {
          toValue: travel,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [translateY]);

  return (
    <Animated.View
      style={[
        styles.scanLine,
        {
          transform: [{ translateY }],
        },
      ]}
    >
      <LinearGradient
        colors={['transparent', 'rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.9)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.scanLineGradient}
      />
    </Animated.View>
  );
};

const FoodScannerScreen = ({ navigation, route }: any) => {
  const { authToken } = useOnboarding();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const device = useCameraDevice ? useCameraDevice('back') : null;
  
  // Исправление для Android: отслеживаем инициализацию insets
  // Это предотвращает растягивание экрана на полную высоту при первом запуске
  // ВАЖНО: проверяем, что insets были обновлены хотя бы один раз
  // Используем состояние для условного рендеринга, чтобы не нарушать правила хуков
  const [isInsetsReady, setIsInsetsReady] = useState(Platform.OS !== 'android');
  const prevInsets = useRef({ top: 0, bottom: 0 });
  
  useEffect(() => {
    if (Platform.OS === 'android') {
      // Проверяем, что insets были обновлены (изменились с начальных значений)
      // Это означает, что SafeAreaProvider инициализировал insets
      const hasChanged = insets.top !== prevInsets.current.top || insets.bottom !== prevInsets.current.bottom;
      
      if (hasChanged) {
        prevInsets.current = { top: insets.top, bottom: insets.bottom };
        // Даем небольшую задержку, чтобы убедиться, что layout пересчитан
        const timer = setTimeout(() => {
          setIsInsetsReady(true);
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [insets.top, insets.bottom]);
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const cameraRef = useRef<any>(null);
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

  // Анимация для "Scanning..."
  const scanTextAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isScanning) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanTextAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(scanTextAnim, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [isScanning]);

  // Запрашиваем разрешения при монтировании экрана
  useEffect(() => {
    const requestCameraPermission = async () => {
      // На Android важно запрашивать разрешения явно при открытии экрана
      if (Platform.OS === 'android' && permission && !permission.granted) {
        try {
          await requestPermission();
        } catch (error) {
          console.error('Error requesting camera permission:', error);
        }
      } else if (!permission?.granted) {
        requestPermission();
      }
    };

    // Небольшая задержка для Android, чтобы экран успел смонтироваться
    const timer = setTimeout(() => {
      requestCameraPermission();
    }, Platform.OS === 'android' ? 100 : 0);

    return () => clearTimeout(timer);
  }, [permission, requestPermission]);

  const analyzeImage = async (imageUri: string) => {
    if (!authToken) {
      Alert.alert(t('foodAnalysis.error') as string, t('login.connectionError') as string);
      return;
    }

    setIsScanning(true);
    setCapturedImage(imageUri);

    try {
      // Сжимаем изображение для API
      const manipResult = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ resize: { width: 800 } }],
        { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
      );

      const response = await fetch(manipResult.uri);
      const blob = await response.blob();

      const reader = new FileReader();
      reader.onloadend = async () => {
        let base64data = reader.result as string;

        if (base64data.includes('base64,')) {
          base64data = base64data.split('base64,')[1];
        }

        console.log('Image size (base64):', Math.round(base64data.length / 1024), 'KB');

        const result = await apiService.analyzeFoodImage(authToken, base64data, language as 'ru' | 'kz' | 'en');

        setIsScanning(false);

        if (result.success && result.data) {
          const payload: any = result.data as any;
          const foodData = payload?.data || result.data;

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
      setIsScanning(false);
      setCapturedImage(null);
      Alert.alert(t('foodAnalysis.error') as string, t('foodScanner.errorDesc') as string);
      console.error('Image analysis error:', error);
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      if (photo?.uri) {
        analyzeImage(photo.uri);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert(t('foodAnalysis.error') as string, t('foodScanner.errorDesc') as string);
    }
  };

  const handlePickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('foodScanner.permissionRequired') as string, t('addMeal.permissionDesc') as string);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      analyzeImage(result.assets[0].uri);
    }
  };

  const handleManualEntry = () => {
    navigation.navigate('AddManualMeal', { mealType, date: selectedDate });
  };

  if (!permission) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>{t('foodScanner.loadingCamera') as string}</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionEmoji}>📸</Text>
        <Text style={styles.permissionTitle}>{t('foodScanner.cameraAccess') as string}</Text>
        <Text style={styles.permissionSubtitle}>
          {t('foodScanner.cameraAccessDesc') as string}
        </Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <LinearGradient
            colors={[COLORS.primary, '#E85A2E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.permissionButtonGradient}
          >
            <Text style={styles.permissionButtonText}>{t('foodScanner.allowAccess') as string}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  // Экран сканирования с захваченным изображением
  if (isScanning && capturedImage) {
    const scanTextOpacity = scanTextAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.5, 1],
    });

    return (
      <View style={styles.scanningContainer}>
        <Animated.Image
          source={{ uri: capturedImage }}
          style={styles.scanningImage}
          resizeMode="cover"
        />

        <View style={styles.scanningOverlay}>
          {/* Рамка сканера */}
          <View style={styles.scanFrame}>
            <ScannerCorner position="topLeft" animated />
            <ScannerCorner position="topRight" animated />
            <ScannerCorner position="bottomLeft" animated />
            <ScannerCorner position="bottomRight" animated />
            <ScanningLine />
          </View>

          {/* Текст "Scanning..." */}
          <View style={styles.scanTextContainer}>
            <BlurView intensity={80} tint="dark" style={styles.scanTextBadge}>
              <Animated.View style={{ opacity: scanTextOpacity }}>
                <Text style={styles.scanningText}>{t('foodScanner.analyzing') as string}</Text>
              </Animated.View>
            </BlurView>
          </View>
        </View>
      </View>
    );
  }

  // Исправление для Android: рендерим контент только после инициализации insets
  // Это предотвращает растягивание экрана на полную высоту при первом запуске
  if (Platform.OS === 'android' && !isInsetsReady) {
    return (
      <View style={styles.container}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          {/* Пустой экран пока insets не готовы */}
        </View>
      </View>
    );
  }

  const safeAreaBottom = Math.max(insets.bottom, 0);
  const baseBottomPadding = Platform.OS === 'ios' ? 40 : 24;
  const bottomBarPadding = baseBottomPadding + safeAreaBottom;

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        {...(device ? { device } : { facing: 'back' })}
        zoom={device?.neutralZoom ?? 0.15}
      >
        {/* Верхняя панель с кнопкой закрытия */}
        <View style={styles.topBar}>
          <BlurView intensity={40} tint="dark" style={styles.topBarBlur}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.topBarTitle}>{t('foodScanner.title') as string}</Text>
            <View style={{ width: 40 }} />
          </BlurView>
        </View>

        {/* Рамка сканера */}
        <View style={styles.scannerFrame}>
          <ScannerCorner position="topLeft" />
          <ScannerCorner position="topRight" />
          <ScannerCorner position="bottomLeft" />
          <ScannerCorner position="bottomRight" />

          <View style={styles.scannerInner}>
            <Text style={styles.scannerHint}>{t('foodScanner.subtitle') as string}</Text>
          </View>
        </View>

        {/* Нижняя панель с кнопками */}
        <View style={styles.bottomBar}>
          <BlurView intensity={60} tint="dark" style={[styles.bottomBarBlur, { paddingBottom: bottomBarPadding }]}>
            <View style={styles.controlsContainer}>
              {/* Кнопка галереи */}
              <TouchableOpacity
                style={styles.sideButton}
                onPress={handlePickFromGallery}
                activeOpacity={0.7}
              >
                <View style={styles.sideButtonInner}>
                  <Image size={28} color="#FFFFFF" strokeWidth={2} />
                </View>
              </TouchableOpacity>

              {/* Кнопка съемки */}
              <TouchableOpacity
                style={styles.captureButton}
                onPress={handleTakePhoto}
                activeOpacity={0.8}
              >
                <View style={styles.captureButtonOuter}>
                  <View style={styles.captureButtonInner} />
                </View>
              </TouchableOpacity>

              {/* Кнопка ручного ввода */}
              <TouchableOpacity
                style={styles.sideButton}
                onPress={handleManualEntry}
                activeOpacity={0.7}
              >
                <View style={styles.sideButtonInner}>
                  <Edit3 size={28} color="#FFFFFF" strokeWidth={2} />
                </View>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </CameraView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  topBarBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '400',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scannerFrame: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.16,
    left: SCREEN_WIDTH * 0.025,
    width: SCAN_FRAME_WIDTH,
    height: SCAN_FRAME_HEIGHT,
    zIndex: 5,
  },
  scannerInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 42, // чуть ниже подсказка
  },
  scannerHint: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  bottomBarBlur: {
    paddingTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    paddingHorizontal: 20,
  },
  controlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  captureButton: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  scanningContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  scanningImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    position: 'absolute',
  },
  scanningOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFrame: {
    width: SCAN_FRAME_WIDTH,
    height: SCAN_FRAME_HEIGHT,
    position: 'relative',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    overflow: 'hidden', // чтобы линия не выходила за рамку
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    top: 0,
    zIndex: 10,
  },
  scanLineGradient: {
    flex: 1,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 10,
  },
  scanTextContainer: {
    position: 'absolute',
    top: '50%',
    alignSelf: 'center',
    transform: [{ translateY: -24 }],
  },
  scanTextBadge: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  scanningText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 1,
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  permissionEmoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  permissionTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionSubtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  permissionButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  permissionButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 48,
  },
  permissionButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: COLORS.textLight,
  },
});

export default FoodScannerScreen;

