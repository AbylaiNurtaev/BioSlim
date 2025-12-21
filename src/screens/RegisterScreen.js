import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SocialButton from '../components/SocialButton';
import GoogleSignInButton from '../components/GoogleSignInButton';
import AppleSignInButton from '../components/AppleSignInButton';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

const RegisterScreen = ({ navigation }) => {
  const { t } = useLanguage();
  const handlePasswordSignIn = () => {
    navigation.navigate('Login');
  };

  const handleSignUp = () => {
    navigation.navigate('SignUp');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={styles.emoji}>🎯</Text>
          <Text style={styles.title}>Добро пожаловать!</Text>
          <Text style={styles.subtitle}>
            Создайте аккаунт и начните свой путь к идеальной форме
          </Text>
        </View>

        <View style={styles.buttonsContainer}>
          <SocialButton
            title="Войти по паролю"
            onPress={handlePasswordSignIn}
            variant="password"
          />

          <GoogleSignInButton
            title="Войти через Google"
            mode="login"
            onSuccess={() => {
              // App.js автоматически переключит на AuthenticatedStack когда isNewUserInOnboarding = false
              // Не нужно навигировать вручную
            }}
            onError={() => {}}
          />

          {Platform.OS === 'ios' && (
            <AppleSignInButton
              title={String(t('login.appleSignIn'))}
              onSuccess={() => {
                // App.js автоматически переключит на AuthenticatedStack когда isNewUserInOnboarding = false
                // Не нужно навигировать вручную
              }}
              onError={() => {}}
            />
          )}

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>или</Text>
            <View style={styles.divider} />
          </View>

          <Text style={styles.skipText} onPress={() => navigation.navigate('Name')}>
            Пропустить регистрацию →
          </Text>
        </View>

        <View style={styles.termsContainer}>
          <Text style={styles.termsText}>
            Продолжая, вы соглашаетесь с нашими{'\n'}
            <Text style={styles.termsLink}>Условиями использования</Text> и{' '}
            <Text style={styles.termsLink}>Политикой конфиденциальности</Text>
          </Text>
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
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingTop: 40,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  emoji: {
    fontSize: 72,
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 17,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  buttonsContainer: {
    width: '100%',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e5e7eb',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  skipText: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
    padding: 16,
  },
  termsContainer: {
    paddingVertical: 16,
  },
  termsText: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  loadingButton: {
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 12,
  },
});

export default RegisterScreen;

