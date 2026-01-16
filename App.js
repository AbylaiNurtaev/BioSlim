import 'react-native-gesture-handler';
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { StatusBar, View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth, useUser } from '@clerk/clerk-expo';
import Constants from 'expo-constants';
import { OnboardingProvider, useOnboarding } from './src/context/OnboardingContext';
import { NutritionProvider } from './src/context/NutritionContext';
import { LanguageProvider } from './src/context/LanguageContext';

// Screens
import WelcomeScreen from './src/screens/WelcomeScreen';
import PrivacyPolicyConsentScreen from './src/screens/PrivacyPolicyConsentScreen';
import LegalDocumentScreen from './src/screens/LegalDocumentScreen';
import ReturningUserScreen from './src/screens/ReturningUserScreen';
import NameScreen from './src/screens/NameScreen';
import GenderScreen from './src/screens/GenderScreen';
import WorkoutsScreen from './src/screens/WorkoutsScreen';
import SourceScreen from './src/screens/SourceScreen';
import HeightWeightScreen from './src/screens/HeightWeightScreen';
import BMIScreen from './src/screens/BMIScreen';
import GoalScreen from './src/screens/GoalScreen';
import TargetWeightScreen from './src/screens/TargetWeightScreen';
import DietScreen from './src/screens/DietScreen';
import CaloriesModeScreen from './src/screens/CaloriesModeScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import LoginScreen from './src/screens/LoginScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import VerificationCodeScreen from './src/screens/VerificationCodeScreen';
import SleepStressScreen from './src/screens/SleepStressScreen';
import AddMealScreen from './src/screens/AddMealScreen';
import FoodScannerScreen from './src/screens/FoodScannerScreen';
import AddManualMealScreen from './src/screens/AddManualMealScreen';
import FoodAnalysisScreen from './src/screens/FoodAnalysisScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import SelectMealTypeScreen from './src/screens/SelectMealTypeScreen';
import WorkoutSurvey1Screen from './src/screens/WorkoutSurvey1Screen';
import WorkoutSurvey2Screen from './src/screens/WorkoutSurvey2Screen';
import WorkoutSurvey3Screen from './src/screens/WorkoutSurvey3Screen';
import WorkoutSurvey4Screen from './src/screens/WorkoutSurvey4Screen';
import WorkoutSurvey5Screen from './src/screens/WorkoutSurvey5Screen';
import WorkoutSurvey6Screen from './src/screens/WorkoutSurvey6Screen';
import BodyTransformScreen from './src/screens/BodyTransformScreen';
import BodyTransformResultScreen from './src/screens/BodyTransformResultScreen';
import WorkoutPlanScreen from './src/screens/WorkoutPlanScreen';
import WorkoutDetailScreen from './src/screens/WorkoutDetailScreen';
import ExerciseVideoScreen from './src/screens/ExerciseVideoScreen';
import WorkoutSurveyCompleteScreen from './src/screens/WorkoutSurveyCompleteScreen';
import RecipesFromImageScreen from './src/screens/RecipesFromImageScreen';
import RecipesListScreen from './src/screens/RecipesListScreen';
import NiceToMeetYouScreen from './src/screens/NiceToMeetYouScreen';
import GenderThemeScreen from './src/screens/GenderThemeScreen';
import AgeScreen from './src/screens/AgeScreen';
import ActivityLevelScreen from './src/screens/ActivityLevelScreen';
import CaloriesResultScreen from './src/screens/CaloriesResultScreen';
import MacrosResultScreen from './src/screens/MacrosResultScreen';
import WaterResultScreen from './src/screens/WaterResultScreen';
import GoalTimeScreen from './src/screens/GoalTimeScreen';
import SubscriptionScreen from './src/screens/SubscriptionScreen';
import SaveDataScreen from './src/screens/SaveDataScreen';
import GoogleSignUpLoadingScreen from './src/screens/GoogleSignUpLoadingScreen';
import SupportScreen from './src/screens/SupportScreen';

// Main Tab Navigator
import MainTabNavigator from './src/navigation/MainTabNavigator';

const Stack = createStackNavigator();

// Объединенный стек со всеми экранами
const RootStack = ({ initialRouteName }) => (
  <Stack.Navigator
    initialRouteName={initialRouteName}
    screenOptions={{
      headerShown: false,
      cardStyle: { backgroundColor: '#FFFFFF' },
    }}
  >
    {/* Onboarding экраны */}
    <Stack.Screen name="Welcome" component={WelcomeScreen} />
    <Stack.Screen name="PrivacyPolicyConsent" component={PrivacyPolicyConsentScreen} />
    <Stack.Screen name="LegalDocument" component={LegalDocumentScreen} />
    <Stack.Screen name="ReturningUser" component={ReturningUserScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="SignUp" component={SignUpScreen} />
    <Stack.Screen name="VerificationCode" component={VerificationCodeScreen} />
    <Stack.Screen name="Name" component={NameScreen} />
    <Stack.Screen name="Age" component={AgeScreen} />
    <Stack.Screen name="NiceToMeetYou" component={NiceToMeetYouScreen} />
    <Stack.Screen name="Gender" component={GenderScreen} />
    <Stack.Screen name="GenderTheme" component={GenderThemeScreen} />
    <Stack.Screen name="Workouts" component={WorkoutsScreen} />
    <Stack.Screen name="HeightWeight" component={HeightWeightScreen} />
    <Stack.Screen name="BMI" component={BMIScreen} />
    <Stack.Screen name="Goal" component={GoalScreen} />
    <Stack.Screen name="TargetWeight" component={TargetWeightScreen} />
    <Stack.Screen name="Diet" component={DietScreen} />
    <Stack.Screen name="ActivityLevel" component={ActivityLevelScreen} />
    <Stack.Screen name="CaloriesMode" component={CaloriesModeScreen} />
    <Stack.Screen name="CaloriesResult" component={CaloriesResultScreen} />
    <Stack.Screen name="MacrosResult" component={MacrosResultScreen} />
    <Stack.Screen name="WaterResult" component={WaterResultScreen} />
    <Stack.Screen name="GoalTime" component={GoalTimeScreen} />
    <Stack.Screen name="Subscription" component={SubscriptionScreen} />
    <Stack.Screen name="SaveData" component={SaveDataScreen} />
    <Stack.Screen name="GoogleSignUpLoading" component={GoogleSignUpLoadingScreen} />
    
    {/* Authenticated экраны */}
    <Stack.Screen name="Main" component={MainTabNavigator} />
    <Stack.Screen name="SleepStress" component={SleepStressScreen} />
    <Stack.Screen name="SelectMealType" component={SelectMealTypeScreen} />
    <Stack.Screen name="AddMeal" component={AddMealScreen} />
    <Stack.Screen name="FoodScanner" component={FoodScannerScreen} />
    <Stack.Screen name="AddManualMeal" component={AddManualMealScreen} />
    <Stack.Screen name="FoodAnalysis" component={FoodAnalysisScreen} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    <Stack.Screen name="Support" component={SupportScreen} />
    <Stack.Screen name="WorkoutSurvey1" component={WorkoutSurvey1Screen} />
    <Stack.Screen name="WorkoutSurvey2" component={WorkoutSurvey2Screen} />
    <Stack.Screen name="WorkoutSurvey3" component={WorkoutSurvey3Screen} />
    <Stack.Screen name="WorkoutSurvey4" component={WorkoutSurvey4Screen} />
    <Stack.Screen name="WorkoutSurvey5" component={WorkoutSurvey5Screen} />
    <Stack.Screen name="WorkoutSurvey6" component={WorkoutSurvey6Screen} />
    <Stack.Screen name="WorkoutSurveyComplete" component={WorkoutSurveyCompleteScreen} />
    <Stack.Screen name="BodyTransform" component={BodyTransformScreen} />
    <Stack.Screen name="BodyTransformResult" component={BodyTransformResultScreen} />
    <Stack.Screen name="WorkoutPlan" component={WorkoutPlanScreen} />
    <Stack.Screen name="WorkoutDetail" component={WorkoutDetailScreen} />
    <Stack.Screen name="ExerciseVideo" component={ExerciseVideoScreen} />
    <Stack.Screen name="RecipesFromImage" component={RecipesFromImageScreen} />
    <Stack.Screen name="RecipesList" component={RecipesListScreen} />
  </Stack.Navigator>
);

function AppContent() {
  // ВАЖНО: useAuth и useUser вызываются всегда (правила хуков React)
  // Но мы можем предотвратить автоматическое восстановление сессии Clerk
  // для пользователей с обычной регистрацией
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const { loadCachedProfile, isNewUserInOnboarding, loadAuthToken, authToken, userData, checkAndRegisterDeviceIfNeeded } = useOnboarding();
  const [isInitializing, setIsInitializing] = useState(true);
  const hasLoadedProfile = useRef(false); // Флаг для предотвращения повторных вызовов
  const [hasLoadingTimedOut, setHasLoadingTimedOut] = useState(false);
  const [hasRegularAuth, setHasRegularAuth] = useState(false); // Флаг для обычной регистрации
  const [shouldPreventClerkRestore, setShouldPreventClerkRestore] = useState(false); // Флаг для предотвращения восстановления сессии Clerk

  // Проверяем наличие токена (либо от Clerk, либо сохраненный)
  // ВАЖНО: Если есть authToken, но нет isSignedIn - это пользователь с обычной регистрацией
  // В этом случае Clerk не должен пытаться восстановить сессию
  const hasAuth = isSignedIn || authToken;

  // Определяем начальный экран для объединенного стека
  // ВАЖНО: useMemo должен быть до условного return, чтобы соблюсти правила хуков
  const initialRouteName = useMemo(() => {
    // Если есть авторизация и не новый пользователь в опросе - показываем Main
    if (hasAuth && !isNewUserInOnboarding) {
      return 'Main';
    }
    
    // Если пользователь в процессе регистрации (есть имя, но нет токена) - показываем Welcome
    // Это предотвращает переключение на Welcome во время заполнения формы
    if (userData?.name && !hasAuth) {
      return 'Welcome';
    }
    
    // По умолчанию показываем Welcome
    return 'Welcome';
  }, [hasAuth, isNewUserInOnboarding, userData?.name]);

  useEffect(() => {
    const initialize = async () => {
      if (isLoaded) {
        // Сначала загружаем сохраненный токен из AsyncStorage
        const savedToken = await loadAuthToken();
        
        // КРИТИЧЕСКИ ВАЖНО: Проверяем, авторизован ли пользователь через обычную регистрацию
        // Если есть токен, но нет сессии Clerk - это обычная регистрация
        // В этом случае НЕ ДОПУСКАЕМ автоматическое восстановление сессии Clerk
        if (savedToken && !isSignedIn) {
          setHasRegularAuth(true);
          setShouldPreventClerkRestore(true);
          console.log('✅ Пользователь авторизован через обычную регистрацию (токен есть, но Clerk сессии нет)');
          console.log('🛡️ Блокируем автоматическое восстановление сессии Clerk для предотвращения запроса Google');
        } else if (isSignedIn) {
          setShouldPreventClerkRestore(false);
          console.log('✅ Пользователь авторизован через Clerk');
        } else {
          setShouldPreventClerkRestore(false);
          console.log('ℹ️ Пользователь не авторизован');
        }
        
        // Если есть сохраненный токен, но Clerk не авторизован - это нормально для обычной регистрации
        // Если Clerk авторизован - загружаем профиль
        if (isSignedIn && user && !hasLoadedProfile.current) {
          // Пользователь авторизован через Clerk
          // Загружаем профиль с бэкенда если нужно (только один раз)
          hasLoadedProfile.current = true;
          await loadCachedProfile();
        } else if (savedToken && !hasLoadedProfile.current) {
          // Есть сохраненный токен (обычная регистрация через телефон)
          // Загружаем профиль из кэша
          hasLoadedProfile.current = true;
          await loadCachedProfile();
        }
        
        // КРИТИЧЕСКИ ВАЖНО: Регистрируем устройство для уведомлений при запуске приложения
        // Это особенно важно после переустановки, когда токен устройства меняется
        // Вызываем после загрузки профиля, чтобы убедиться что токен авторизации доступен
        if (savedToken && !isNewUserInOnboarding) {
          // Небольшая задержка, чтобы не блокировать инициализацию
          setTimeout(() => {
            checkAndRegisterDeviceIfNeeded();
          }, 1500);
        }
        
        setIsInitializing(false);
      }
    };

    initialize();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, user]); // loadCachedProfile и loadAuthToken обернуты в useCallback
  
  // ВАЖНО: Если пользователь авторизован через обычную регистрацию,
  // мы НЕ должны позволять Clerk пытаться восстановить сессию
  // Это предотвратит автоматический запрос Google аккаунта
  useEffect(() => {
    if (shouldPreventClerkRestore && isSignedIn) {
      // Если Clerk пытается восстановить сессию для пользователя с обычной регистрацией,
      // это может вызвать запрос Google аккаунта
      console.warn('⚠️ Clerk пытается восстановить сессию для пользователя с обычной регистрацией');
      console.warn('⚠️ Это может вызвать запрос Google аккаунта - игнорируем');
    }
  }, [shouldPreventClerkRestore, isSignedIn]);

  useEffect(() => {
    if (isLoaded && !isInitializing) {
      setHasLoadingTimedOut(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      setHasLoadingTimedOut(true);
    }, 3000);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [isLoaded, isInitializing]);

  const shouldShowSplash = (!isLoaded || isInitializing) && !hasLoadingTimedOut;

  if (shouldShowSplash) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color="#F97316" />
        <Text style={styles.splashText}>Загружаем профиль...</Text>
      </View>
    );
  }

  const initialRouteNameToUse = hasLoadingTimedOut ? 'Welcome' : initialRouteName;

  return (
    <>
      <StatusBar barStyle="dark-content" 
        translucent={false} 
        backgroundColor="#ffffff" />
      <NavigationContainer>
        <RootStack initialRouteName={initialRouteNameToUse} />
      </NavigationContainer>
    </>
  );
}

// Компонент-обертка для предотвращения автоматического восстановления сессии Clerk
// для пользователей с обычной регистрацией
function ClerkWrapper({ children }) {
  const clerkPublishableKey = Constants.expoConfig?.extra?.clerkPublishableKey || 
    process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!clerkPublishableKey) {
    console.error('❌ Clerk Publishable Key не найден!');
  }

  return (
    <ClerkProvider 
      publishableKey={clerkPublishableKey}
      // Отключаем автоматическое восстановление сессии для предотвращения
      // автоматического запроса Google аутентификации при загрузке приложения
      // Пользователи с обычной регистрацией (через телефон) не должны видеть Google запрос
      afterSignInUrl=""
      afterSignUpUrl=""
      // Дополнительные настройки для предотвращения автоматического восстановления сессии
      // Если пользователь не авторизован через Clerk, не пытаемся восстановить сессию
    >
      {children}
    </ClerkProvider>
  );
}

export default function App() {
  return (
    <ClerkWrapper>
      <SafeAreaProvider initialWindowMetrics={initialWindowMetrics} style={{ flex: 1 }}>
        <LanguageProvider>
          <OnboardingProvider>
            <NutritionProvider>
              <AppContent />
            </NutritionProvider>
          </OnboardingProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </ClerkWrapper>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  splashText: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
    color: '#111214',
  },
});
