import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

const PRIVACY_ACCEPT_KEY = 'privacy_policy_accepted_v1';

const ReturningUserScreen = ({ navigation }) => {
  const [hasChecked, setHasChecked] = useState(false);
  const { t, language, setLanguage } = useLanguage();

  useEffect(() => {
    let isMounted = true;
    const check = async () => {
      try {
        const accepted = await AsyncStorage.getItem(PRIVACY_ACCEPT_KEY);
        if (!isMounted) return;
        if (accepted !== 'true') {
          // Без согласия не даём идти дальше
          navigation.replace('PrivacyPolicyConsent', { nextRoute: 'ReturningUser' });
          return;
        }
        setHasChecked(true);
      } catch {
        if (!isMounted) return;
        // Если не смогли прочитать — на всякий случай показываем согласие
        navigation.replace('PrivacyPolicyConsent', { nextRoute: 'ReturningUser' });
      }
    };
    void check();
    return () => {
      isMounted = false;
    };
  }, [navigation]);

  const handleYes = () => {
    navigation.navigate('Login');
  };

  const handleNo = () => {
    // По требованию: всегда показываем конфиденциальность, даже если уже принимал(а)
    navigation.navigate('PrivacyPolicyConsent', { nextRoute: 'Name' });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.center}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.title}>{String(t('returningUser.title'))}</Text>
        <Text style={styles.subtitle}>
          {String(t('returningUser.subtitle'))}
        </Text>

        <View style={styles.buttons}>
          <TouchableOpacity activeOpacity={0.9} style={styles.primaryButton} onPress={handleYes}>
            <Text style={styles.primaryText}>{String(t('returningUser.yesButton'))}</Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.9} style={styles.secondaryButton} onPress={handleNo}>
            <Text style={styles.secondaryText}>{String(t('returningUser.noButton'))}</Text>
          </TouchableOpacity>
        </View>

        {/* Переключатель языка */}
        <View style={styles.languageContainer}>
          <Text style={styles.languageLabel}>{String(t('language.select'))}</Text>
          <View style={styles.languageButtons}>
            <TouchableOpacity
              style={[styles.languageButton, language === 'ru' && styles.languageButtonActive]}
              onPress={() => setLanguage('ru')}
              activeOpacity={0.7}
            >
              <Text style={[styles.languageButtonText, language === 'ru' && styles.languageButtonTextActive]}>
                🇷🇺 {String(t('language.russian'))}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.languageButton, language === 'en' && styles.languageButtonActive]}
              onPress={() => setLanguage('en')}
              activeOpacity={0.7}
            >
              <Text style={[styles.languageButtonText, language === 'en' && styles.languageButtonTextActive]}>
                🇬🇧 {String(t('language.english'))}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.languageButton, language === 'kz' && styles.languageButtonActive]}
              onPress={() => setLanguage('kz')}
              activeOpacity={0.7}
            >
              <Text style={[styles.languageButtonText, language === 'kz' && styles.languageButtonTextActive]}>
                🇰🇿 {String(t('language.kazakh'))}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
    width: 150,
    height: 150,
    marginBottom: 18,
    borderRadius: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  buttons: {
    width: '100%',
    marginTop: 6,
    gap: 12,
  },
  primaryButton: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(17, 24, 39, 0.08)',
  },
  secondaryText: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '800',
  },
  languageContainer: {
    marginTop: 32,
    width: '100%',
    alignItems: 'center',
  },
  languageLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 12,
    fontWeight: '600',
  },
  languageButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  languageButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  languageButtonActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  languageButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  languageButtonTextActive: {
    color: '#FFFFFF',
  },
});

export default ReturningUserScreen;


