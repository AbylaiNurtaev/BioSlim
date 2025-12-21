import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const WaterResultScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const params = route?.params || {};
  const { waterMl, onNext } = params;
  const isMountedRef = useRef(true);
  const [hasCalledNext, setHasCalledNext] = useState(false);
  
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  const handleContinue = () => {
    try {
      const currentOnNext = route?.params?.onNext;
      if (currentOnNext && typeof currentOnNext === 'function') {
        console.log('🚀 WaterResultScreen: Auto continue');
        setHasCalledNext(true);
        currentOnNext();
      } else {
        console.warn('⚠️ WaterResultScreen: onNext is not available');
      }
    } catch (error) {
      console.error('❌ Error calling onNext in WaterResultScreen:', error);
    }
  };

  // Сбрасываем состояние при фокусе на экране
  useFocusEffect(
    React.useCallback(() => {
      setHasCalledNext(false);
      isMountedRef.current = true;
    }, [])
  );

  useEffect(() => {
    isMountedRef.current = true;
    
    // Проверяем наличие необходимых данных
    if (!waterMl && waterMl !== 0) {
      console.error('❌ WaterResultScreen: waterMl is missing');
      if (navigation?.canGoBack?.()) {
        navigation.goBack();
      }
      return;
    }
    
    // Анимация появления контента
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Автоматический переход через 2 секунды
    const autoNextTimer = setTimeout(() => {
      if (isMountedRef.current && !hasCalledNext) {
        handleContinue();
      }
    }, 2000);

    return () => {
      isMountedRef.current = false;
      clearTimeout(autoNextTimer);
    };
  }, [waterMl, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Lottie анимация на весь экран */}
      <View style={styles.lottieBackground}>
        <LottieView
          source={require('../../assets/Wave Progress.json')}
          autoPlay
          loop={true}
          style={styles.lottie}
        />
      </View>
      
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.centerContent,
            {
              opacity,
              transform: [{ translateY }, { scale }],
            },
          ]}
        >
          <Text style={styles.label}>
            {t('nutrition.waterLabel')}
          </Text>
          <View style={styles.valueContainer}>
            <Animated.Text style={[styles.value, { opacity }]}>
              {waterMl || 0}
            </Animated.Text>
            <Text style={styles.unit}>
              {t('nutrition.waterUnit')}
            </Text>
          </View>
          <Text style={styles.description}>
            {t('nutrition.waterDescription')}
          </Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  lottieBackground: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 0,
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 1,
  },
  centerContent: {
    alignItems: 'center',
  },
  label: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 24,
    textAlign: 'center',
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  value: {
    fontSize: 72,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -2,
  },
  unit: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textLight,
    marginLeft: 8,
  },
  description: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 8,
  },
});

export default WaterResultScreen;
