import 'react-native-gesture-handler';
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { StatusBar, View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth, useUser } from '@clerk/clerk-expo';
import Constants from 'expo-constants';
import { OnboardingProvider, useOnboarding } from './src/context/OnboardingContext';
import { NutritionProvider } from './src/context/NutritionContext';
import { LanguageProvider } from './src/context/LanguageContext';

// Screens
import WelcomeScreen from './src/screens/WelcomeScreen';
import NameScreen from './src/screens/NameScreen';
import GenderScreen from './src/screens/GenderScreen';
import WorkoutsScreen from './src/screens/WorkoutsScreen';
import SourceScreen from './src/screens/SourceScreen';
import HeightWeightScreen from './src/screens/HeightWeightScreen';
import BMIScreen from './src/screens/BMIScreen';
import GoalScreen from './src/screens/GoalScreen';
import TargetWeightScreen from './src/screens/TargetWeightScreen';
import SpeedScreen from './src/screens/SpeedScreen';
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

// Main Tab Navigator
import MainTabNavigator from './src/navigation/MainTabNavigator';

const Stack = createStackNavigator();

const AuthenticatedStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      cardStyle: { backgroundColor: '#FFFFFF' },
    }}
  >
    <Stack.Screen name="Main" component={MainTabNavigator} />
    <Stack.Screen name="SleepStress" component={SleepStressScreen} />
    <Stack.Screen name="SelectMealType" component={SelectMealTypeScreen} />
    <Stack.Screen name="AddMeal" component={AddMealScreen} />
    <Stack.Screen name="FoodScanner" component={FoodScannerScreen} />
    <Stack.Screen name="AddManualMeal" component={AddManualMealScreen} />
    <Stack.Screen name="FoodAnalysis" component={FoodAnalysisScreen} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} />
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

const OnboardingStack = () => (
  <Stack.Navigator
    initialRouteName="Welcome"
    screenOptions={{
      headerShown: false,
      cardStyle: { backgroundColor: '#FFFFFF' },
    }}
  >
    <Stack.Screen name="Welcome" component={WelcomeScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="SignUp" component={SignUpScreen} />
    <Stack.Screen name="VerificationCode" component={VerificationCodeScreen} />
    <Stack.Screen name="Name" component={NameScreen} />
    <Stack.Screen name="Gender" component={GenderScreen} />
    <Stack.Screen name="Workouts" component={WorkoutsScreen} />
    <Stack.Screen name="Source" component={SourceScreen} />
    <Stack.Screen name="HeightWeight" component={HeightWeightScreen} />
    <Stack.Screen name="BMI" component={BMIScreen} />
    <Stack.Screen name="Goal" component={GoalScreen} />
    <Stack.Screen name="TargetWeight" component={TargetWeightScreen} />
    <Stack.Screen name="Speed" component={SpeedScreen} />
    <Stack.Screen name="Diet" component={DietScreen} />
    <Stack.Screen name="CaloriesMode" component={CaloriesModeScreen} />
  </Stack.Navigator>
);

function AppContent() {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const { loadCachedProfile, isNewUserInOnboarding, loadAuthToken, authToken } = useOnboarding();
  const [isInitializing, setIsInitializing] = useState(true);
  const hasLoadedProfile = useRef(false); // Флаг для предотвращения повторных вызовов

  useEffect(() => {
    const initialize = async () => {
      if (isLoaded) {
        // Сначала загружаем сохраненный токен из AsyncStorage
        const savedToken = await loadAuthToken();
        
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
        setIsInitializing(false);
      }
    };

    initialize();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, user]); // loadCachedProfile и loadAuthToken обернуты в useCallback

  if (!isLoaded || isInitializing) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color="#F97316" />
        <Text style={styles.splashText}>Загружаем профиль...</Text>
      </View>
    );
  }

  // Проверяем наличие токена (либо от Clerk, либо сохраненный)
  const hasAuth = isSignedIn || authToken;

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer>
        {/* Если есть авторизация и не новый пользователь в опросе, показываем AuthenticatedStack */}
        {hasAuth && !isNewUserInOnboarding ? <AuthenticatedStack /> : <OnboardingStack />}
      </NavigationContainer>
    </>
  );
}

export default function App() {
  const clerkPublishableKey = Constants.expoConfig?.extra?.clerkPublishableKey || 
    process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || 
    'pk_test_bGlrZWQtYnVycm8tMC5jbGVyay5hY2NvdW50cy5kZXYk';

  if (!clerkPublishableKey) {
    console.error('❌ Clerk Publishable Key не найден!');
  }

  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <SafeAreaProvider>
        <LanguageProvider>
          <OnboardingProvider>
            <NutritionProvider>
              <AppContent />
            </NutritionProvider>
          </OnboardingProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </ClerkProvider>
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
