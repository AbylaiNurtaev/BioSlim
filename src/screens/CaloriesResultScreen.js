import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const CaloriesResultScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const params = route?.params || {};
  const { calories, onNext } = params;
  const isMountedRef = useRef(true);
  const [hasCalledNext, setHasCalledNext] = useState(false);
  
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  const handleContinue = () => {
    try {
      const currentOnNext = route?.params?.onNext;
      if (currentOnNext && typeof currentOnNext === 'function') {
        console.log('🚀 CaloriesResultScreen: Manual continue button pressed');
        setHasCalledNext(true);
        currentOnNext();
      } else {
        console.warn('⚠️ CaloriesResultScreen: onNext is not available');
      }
    } catch (error) {
      console.error('❌ Error calling onNext in CaloriesResultScreen:', error);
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
    if (!calories && calories !== 0) {
      console.error('❌ CaloriesResultScreen: calories is missing');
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
  }, [calories, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Lottie анимация сверху */}
      <View style={styles.lottieTopContainer}>
        <LottieView
          source={require('../../assets/Cooking egg.json')}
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
          <Text style={styles.label}>{t('nutrition.caloriesLabel')}</Text>
          <View style={styles.valueContainer}>
            <Animated.Text style={[styles.value, { opacity }]}>
              {calories || 0}
            </Animated.Text>
            <Text style={styles.unit}>{t('nutrition.caloriesUnit')}</Text>
          </View>
          <Text style={styles.description}>{t('nutrition.caloriesDescription')}</Text>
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

export default CaloriesResultScreen;

