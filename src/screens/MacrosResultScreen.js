import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const MacrosResultScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const params = route?.params || {};
  const { proteins, carbs, fats, onNext } = params;
  const isMountedRef = useRef(true);
  const [hasCalledNext, setHasCalledNext] = useState(false);
  
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  const handleContinue = () => {
    try {
      const currentOnNext = route?.params?.onNext;
      if (currentOnNext && typeof currentOnNext === 'function') {
        console.log('🚀 MacrosResultScreen: Manual continue button pressed');
        setHasCalledNext(true);
        currentOnNext();
      } else {
        console.warn('⚠️ MacrosResultScreen: onNext is not available');
      }
    } catch (error) {
      console.error('❌ Error calling onNext in MacrosResultScreen:', error);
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
    if ((!proteins && proteins !== 0) || (!carbs && carbs !== 0) || (!fats && fats !== 0)) {
      console.error('❌ MacrosResultScreen: missing macro data');
      if (navigation?.canGoBack?.()) {
        navigation.goBack();
      }
      return;
    }
    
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

    return () => {
      isMountedRef.current = false;
    };
  }, [proteins, carbs, fats, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Lottie анимация сверху */}
      <View style={styles.lottieTopContainer}>
        <LottieView
          source={require('../../assets/Food Carousel.json')}
          autoPlay
          loop={true}
          style={styles.lottieTop}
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
          <Text style={styles.label}>{t('nutrition.macrosLabel')}</Text>
          
          <View style={styles.macrosContainer}>
            <View style={styles.macroItem}>
              <View style={styles.macroValueContainer}>
                <Text style={styles.macroValue}>{proteins || 0}</Text>
                <Text style={styles.macroUnit}>{t('nutrition.proteinsUnit')}</Text>
              </View>
              <Text style={styles.macroLabel}>{t('nutrition.proteins')}</Text>
            </View>
            
            <View style={styles.macroItem}>
              <View style={styles.macroValueContainer}>
                <Text style={styles.macroValue}>{carbs || 0}</Text>
                <Text style={styles.macroUnit}>{t('nutrition.carbsUnit')}</Text>
              </View>
              <Text style={styles.macroLabel}>{t('nutrition.carbs')}</Text>
            </View>
            
            <View style={styles.macroItem}>
              <View style={styles.macroValueContainer}>
                <Text style={styles.macroValue}>{fats || 0}</Text>
                <Text style={styles.macroUnit}>{t('nutrition.fatsUnit')}</Text>
              </View>
              <Text style={styles.macroLabel}>{t('nutrition.fats')}</Text>
            </View>
          </View>
          
          <Text style={styles.description}>{t('nutrition.macrosDescription')}</Text>
        </Animated.View>
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={handleContinue}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#F97316', '#EA580C']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>{t('nutrition.continue')}</Text>
            </LinearGradient>
          </TouchableOpacity>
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
  lottieTopContainer: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    height: 200,
    zIndex: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottieTop: {
    width: 200,
    height: 200,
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
    width: '100%',
  },
  label: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 40,
    textAlign: 'center',
  },
  macrosContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 32,
  },
  macroItem: {
    alignItems: 'center',
    flex: 1,
  },
  macroValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  macroValue: {
    fontSize: 48,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -1,
  },
  macroUnit: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textLight,
    marginLeft: 4,
  },
  macroLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
    marginTop: 8,
  },
  description: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 24,
  },
  buttonContainer: {
    width: '100%',
    paddingTop: 32,
    paddingBottom: 20,
  },
  button: {
    borderRadius: 30,
    overflow: 'hidden',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonGradient: {
    height: 60,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 18,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

export default MacrosResultScreen;

