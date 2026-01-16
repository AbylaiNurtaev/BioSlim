import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen } from '../utils/responsive';

const SaveDataScreen = ({ route }) => {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const params = route?.params || {};
  const { onNext } = params;
  const isMountedRef = useRef(true);
  const [hasCalledNext, setHasCalledNext] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(30)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    isMountedRef.current = true;
    
    // Анимация появления логотипа и текста одновременно
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 750,
        useNativeDriver: true,
      }),
      Animated.timing(logoTranslateY, {
        toValue: 0,
        duration: 750,
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 750,
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 750,
        useNativeDriver: true,
      }),
      Animated.timing(textTranslateY, {
        toValue: 0,
        duration: 750,
        useNativeDriver: true,
      }),
    ]).start();

    // Автоматический переход через 2 секунды
    const autoNextTimer = setTimeout(async () => {
      if (isMountedRef.current && !hasCalledNext && onNext) {
        setHasCalledNext(true);
        setIsProcessing(true);
        try {
          await onNext();
        } catch (error) {
          console.error('Error during onNext in SaveDataScreen:', error);
          setIsProcessing(false);
        }
      }
    }, 2000);

    return () => {
      isMountedRef.current = false;
      clearTimeout(autoNextTimer);
    };
  }, [onNext]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [
                { translateY: logoTranslateY },
                { scale: logoScale },
              ],
            },
          ]}
        >
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.textContainer,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text style={styles.text}>{t('saveData.message')}</Text>
          
          {isProcessing && (
            <View style={styles.loaderContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
              <Text style={styles.loaderText}>{t('saveData.processing') || 'Пожалуйста, подождите...'}</Text>
            </View>
          )}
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
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logoContainer: {
    marginBottom: 32,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 12,
  },
  textContainer: {
    alignItems: 'center',
  },
  text: {
    fontSize: isVerySmallScreen ? 20 : 24,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 32,
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  loaderContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  loader: {
    marginBottom: 12,
  },
  loaderText: {
    fontSize: 14,
    color: COLORS.textLight,
    fontWeight: '500',
  },
});

export default SaveDataScreen;

