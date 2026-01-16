import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

const NiceToMeetYouScreen = ({ navigation, route }) => {
  const { userData } = useOnboarding();
  const { t } = useLanguage();
  const nameFromParams = route?.params?.name;
  const name = useMemo(() => nameFromParams || userData?.name || '', [nameFromParams, userData?.name]);

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslate = useRef(new Animated.Value(25)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    let timeoutId;
    let isMounted = true;

    // если имя пустое — возвращаем на экран ввода
    if (!name) {
      navigation.replace('Name');
      return () => {};
    }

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
      navigation.replace('Age');
    }, 1600);

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [name, navigation, logoOpacity, logoTranslate, logoScale, textOpacity, textTranslate]);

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
          {String(t('niceToMeetYou.greeting'))}{'\n'}{name}!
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
  logo: {
    width: 110,
    height: 110,
    marginBottom: 18,
    borderRadius: 12,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.8,
    lineHeight: 40,
  },
});

export default NiceToMeetYouScreen;


