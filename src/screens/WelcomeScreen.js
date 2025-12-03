import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

const WelcomeScreen = ({ navigation }) => {
  const { t, language, setLanguage } = useLanguage();
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  const handleStart = () => {
    navigation.navigate('Name');
  };

  const handleLanguageSelect = async (lang) => {
    await setLanguage(lang);
    setShowLanguageModal(false);
  };

  const getLanguageName = (lang) => {
    switch (lang) {
      case 'ru':
        return t('language.russian');
      case 'en':
        return t('language.english');
      case 'kz':
        return t('language.kazakh');
      default:
        return t('language.russian');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Кнопка выбора языка */}
        <TouchableOpacity
          style={styles.languageButton}
          onPress={() => setShowLanguageModal(true)}
        >
          <Text style={styles.languageButtonText}>{getLanguageName(language)}</Text>
          <Text style={styles.languageButtonIcon}>🌐</Text>
        </TouchableOpacity>

        <View style={styles.headerContainer}>
          <Text style={styles.logo}>🔥</Text>
          <Text style={styles.title}>{t('welcome.title')}</Text>
          <Text style={styles.subtitle}>{t('welcome.subtitle')}</Text>
        </View>

        <View style={styles.featuresContainer}>
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>📊</Text>
            <Text style={styles.featureText}>{t('welcome.feature1')}</Text>
          </View>
          
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>💪</Text>
            <Text style={styles.featureText}>{t('welcome.feature2')}</Text>
          </View>
          
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>🎯</Text>
            <Text style={styles.featureText}>{t('welcome.feature3')}</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.button} onPress={handleStart}>
            <Text style={styles.buttonText}>{t('welcome.startButton')}</Text>
          </TouchableOpacity>

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>{t('welcome.loginText')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>{t('welcome.loginLink')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Модальное окно выбора языка */}
      <Modal
        visible={showLanguageModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('language.select')}</Text>
            
            <TouchableOpacity
              style={[styles.languageOption, language === 'ru' && styles.languageOptionActive]}
              onPress={() => handleLanguageSelect('ru')}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇷🇺</Text>
                <Text style={[styles.languageOptionText, language === 'ru' && styles.languageOptionTextActive]}>
                  {t('language.russian')}
                </Text>
              </View>
              {language === 'ru' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.languageOption, language === 'en' && styles.languageOptionActive]}
              onPress={() => handleLanguageSelect('en')}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇬🇧</Text>
                <Text style={[styles.languageOptionText, language === 'en' && styles.languageOptionTextActive]}>
                  {t('language.english')}
                </Text>
              </View>
              {language === 'en' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.languageOption, language === 'kz' && styles.languageOptionActive]}
              onPress={() => handleLanguageSelect('kz')}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇰🇿</Text>
                <Text style={[styles.languageOptionText, language === 'kz' && styles.languageOptionTextActive]}>
                  {t('language.kazakh')}
                </Text>
              </View>
              {language === 'kz' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowLanguageModal(false)}
            >
              <Text style={styles.modalCloseButtonText}>{t('profile.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: 0,
  },
  logo: {
    fontSize: 80,
    marginBottom: 16,
  },
  title: {
    fontSize: 48,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 26,
  },
  featuresContainer: {
    marginBottom: 20,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  featureIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  featureText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    backgroundColor: COLORS.primary,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    fontSize: 15,
    color: COLORS.textLight,
  },
  loginLink: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    marginBottom: 20,
  },
  languageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginRight: 6,
  },
  languageButtonIcon: {
    fontSize: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(17, 24, 39, 0.06)',
  },
  languageOptionActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  languageOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  languageFlag: {
    fontSize: 20,
  },
  languageOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  languageOptionTextActive: {
    color: '#FFFFFF',
  },
  checkmark: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalCloseButton: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  modalCloseButtonText: {
    fontSize: 15,
    color: COLORS.textLight,
    fontWeight: '600',
  },
});

export default WelcomeScreen;

