import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import SocialButton from '../components/SocialButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';

// Обязательно для правильной работы на iOS
WebBrowser.maybeCompleteAuthSession();

// ВАЖНО: Замените на ваш WEB Client ID из Google Cloud Console
// Для Expo нужен именно Web Client ID, а не iOS!
const WEB_CLIENT_ID = '729883005259-ek7ffreo16511vqqbu3gojuvqvi3o66l.apps.googleusercontent.com';

const RegisterScreen = ({ navigation }) => {
  const { googleSignIn } = useOnboarding();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Настройка Google OAuth Discovery
  const discovery = {
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
  };

  // Создаем redirect URI для Expo
  // Для Expo Go это будет: https://auth.expo.io/@anonymous/calify
  const redirectUri = AuthSession.makeRedirectUri({
    useProxy: true, // Используем Expo Auth Proxy для разработки
  });

  // Логируем redirect URI для отладки
  console.log('🔗 Redirect URI:', redirectUri);
  console.log('📱 Добавьте этот URI в Google Console: Authorized redirect URIs');

  // Настраиваем Google Auth Request с IdToken flow (implicit)
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: WEB_CLIENT_ID,
      redirectUri,
      scopes: ['openid', 'profile', 'email'],
      // Используем IdToken для implicit flow (без client_secret)
      responseType: AuthSession.ResponseType.IdToken,
      usePKCE: false, // Для implicit flow не нужен PKCE
      extraParams: {
        // Дополнительные параметры для более стабильной работыМ
        access_type: 'offline',
        prompt: 'select_account', // Всегда показывать выбор аккаунта
      },
    },
    discovery
  );

  // Обрабатываем ответ от Google
  useEffect(() => {
    if (response?.type === 'success') {
      console.log('✅ Google auth successful');
      const { id_token } = response.params;
      
      if (id_token) {
        console.log('✅ Got id_token');
        handleGoogleAuthSuccess(id_token);
      } else {
        console.error('❌ No id_token in response:', response.params);
        setIsGoogleLoading(false);
        Alert.alert('Ошибка', 'Не удалось получить токен от Google');
      }
    } else if (response?.type === 'error') {
      console.error('❌ Google auth error:', response.error);
      console.error('Error params:', response.params);
      setIsGoogleLoading(false);
      
      const errorMsg = response.params?.error_description || response.error?.message || 'Неизвестная ошибка';
      Alert.alert('Ошибка Google OAuth', errorMsg);
    } else if (response?.type === 'cancel') {
      console.log('⚠️ User cancelled Google auth');
      setIsGoogleLoading(false);
    }
  }, [response]);

  const handleGoogleAuthSuccess = async (idToken) => {
    try {
      console.log('Sending id_token to backend...');
      const result = await googleSignIn(idToken);
      
      setIsGoogleLoading(false);
      
      if (result.success) {
        Alert.alert(
          'Успешно! 🎉',
          'Вы успешно вошли через Google',
          [{ text: 'OK', onPress: () => navigation.navigate('Welcome') }]
        );
      } else {
        Alert.alert('Ошибка', result.error || 'Не удалось войти через Google');
      }
    } catch (error) {
      setIsGoogleLoading(false);
      console.error('Backend auth error:', error);
      Alert.alert(
        'Ошибка',
        `Не удалось войти через Google: ${error.message || error.toString()}`
      );
    }
  };

  const handlePasswordSignIn = () => {
    navigation.navigate('Login');
  };

  const handleGoogleSignIn = async () => {
    console.log('Starting Google Sign In with Expo AuthSession...');
    setIsGoogleLoading(true);
    
    try {
      // Открываем браузер для Google OAuth
      await promptAsync();
    } catch (error) {
      setIsGoogleLoading(false);
      console.error('Failed to start Google auth:', error);
      Alert.alert('Ошибка', 'Не удалось запустить авторизацию Google');
    }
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

          {isGoogleLoading ? (
            <View style={styles.loadingButton}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Вход через Google...</Text>
            </View>
          ) : (
            <SocialButton
              title="Войти через Google"
              icon={require('../../assets/icons/google.webp')}
              onPress={handleGoogleSignIn}
              variant="google"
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

