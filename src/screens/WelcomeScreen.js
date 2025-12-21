import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRIVACY_ACCEPT_KEY = 'privacy_policy_accepted_v1';

const WelcomeScreen = ({ navigation }) => {
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(10)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleTranslate = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    let timeoutId;
    let isMounted = true;

    const run = async () => {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(titleOpacity, { toValue: 1, duration: 550, useNativeDriver: true }),
          Animated.timing(titleTranslate, { toValue: 0, duration: 550, useNativeDriver: true }),
        ]),
        Animated.delay(120),
        Animated.parallel([
          Animated.timing(subtitleOpacity, { toValue: 1, duration: 520, useNativeDriver: true }),
          Animated.timing(subtitleTranslate, { toValue: 0, duration: 520, useNativeDriver: true }),
        ]),
      ]).start();

      const accepted = await AsyncStorage.getItem(PRIVACY_ACCEPT_KEY);
      timeoutId = setTimeout(() => {
        if (!isMounted) return;
        if (accepted === 'true') {
          navigation.replace('ReturningUser');
        } else {
          navigation.replace('PrivacyPolicyConsent', { nextRoute: 'ReturningUser' });
        }
      }, 2000);
    };

    void run();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [navigation, subtitleOpacity, subtitleTranslate, titleOpacity, titleTranslate]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.center}>
        <Animated.Text
          style={[
            styles.title,
            { opacity: titleOpacity, transform: [{ translateY: titleTranslate }] },
          ]}
        >
          BioSlim
        </Animated.Text>

        <Animated.Text
          style={[
            styles.subtitle,
            { opacity: subtitleOpacity, transform: [{ translateY: subtitleTranslate }] },
          ]}
        >
          Ваш персональный помощник в трансформации тела
        </Animated.Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  title: {
    fontSize: 44,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -1.2,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default WelcomeScreen;
