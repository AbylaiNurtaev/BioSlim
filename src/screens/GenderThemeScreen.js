import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

const ORANGE = '#F97316';
const PINK = '#EC4899';

const GenderThemeScreen = ({ navigation, route }) => {
  const { userData } = useOnboarding();
  const { t } = useLanguage();
  const genderParam = route?.params?.gender; // 'male' | 'female'

  const genderLabel = useMemo(() => {
    // userData.gender у нас хранится как "мужской"/"женский"
    if (genderParam === 'male') return String(t('genderTheme.male'));
    if (genderParam === 'female') return String(t('genderTheme.female'));
    if (String(userData?.gender).toLowerCase().includes('муж') || 
        String(userData?.gender).toLowerCase() === 'male') return String(t('genderTheme.male'));
    return String(t('genderTheme.female'));
  }, [genderParam, userData?.gender, t]);

  const accent = useMemo(() => {
    if (genderParam === 'female') return PINK;
    if (genderParam === 'male') return ORANGE;
    if (String(userData?.gender).toLowerCase().includes('жен')) return PINK;
    return ORANGE;
  }, [genderParam, userData?.gender]);

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslate = useRef(new Animated.Value(25)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    let timeoutId;
    let isMounted = true;

    Animated.parallel([
      Animated.timing(logoOpacity, { 
        toValue: 1, 
        duration: 750, 
        useNativeDriver: true 
      }),
      Animated.timing(logoTranslate, { 
        toValue: 0, 
        duration: 750, 
        useNativeDriver: true 
      }),
      Animated.timing(logoScale, { 
        toValue: 1, 
        duration: 750, 
        useNativeDriver: true 
      }),
      Animated.timing(textOpacity, { 
        toValue: 1, 
        duration: 750, 
        useNativeDriver: true 
      }),
      Animated.timing(textTranslate, { 
        toValue: 0, 
        duration: 750, 
        useNativeDriver: true 
      }),
    ]).start();

    timeoutId = setTimeout(() => {
      if (!isMounted) return;
      navigation.replace('HeightWeight');
    }, 1600);

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [navigation, logoOpacity, logoTranslate, logoScale, textOpacity, textTranslate]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.center}>
        <Animated.View style={{ 
          opacity: logoOpacity, 
          transform: [
            { translateY: logoTranslate },
            { scale: logoScale }
          ] 
        }}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        </Animated.View>

        <Animated.Text
          style={[
            styles.title,
            { opacity: textOpacity, transform: [{ translateY: textTranslate }] },
          ]}
        >
          {String(t('genderTheme.great'))}
        </Animated.Text>

        <Animated.Text
          style={[
            styles.subtitle,
            { opacity: textOpacity, transform: [{ translateY: textTranslate }] },
          ]}
        >
          {String(t('genderTheme.willSetup'))}
          <Text style={[styles.accent, { color: accent }]}>{genderLabel}</Text>.
        </Animated.Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: { width: 110, height: 110, marginBottom: 16, borderRadius: 12 },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.8,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  accent: { fontWeight: '900' },
});

export default GenderThemeScreen;


