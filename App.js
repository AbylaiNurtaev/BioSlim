import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OnboardingProvider } from './src/context/OnboardingContext';

// Screens
import WelcomeScreen from './src/screens/WelcomeScreen';
import NameScreen from './src/screens/NameScreen';
import GenderScreen from './src/screens/GenderScreen';
import WorkoutsScreen from './src/screens/WorkoutsScreen';
import SourceScreen from './src/screens/SourceScreen';
import HeightWeightScreen from './src/screens/HeightWeightScreen';
import GoalScreen from './src/screens/GoalScreen';
import TargetWeightScreen from './src/screens/TargetWeightScreen';
import SpeedScreen from './src/screens/SpeedScreen';
import DietScreen from './src/screens/DietScreen';
import ResultsScreen from './src/screens/ResultsScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import LoginScreen from './src/screens/LoginScreen';
import SignUpScreen from './src/screens/SignUpScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <OnboardingProvider>
        <StatusBar barStyle="dark-content" />
        <NavigationContainer>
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
            <Stack.Screen name="Name" component={NameScreen} />
            <Stack.Screen name="Gender" component={GenderScreen} />
            <Stack.Screen name="Workouts" component={WorkoutsScreen} />
            <Stack.Screen name="Source" component={SourceScreen} />
            <Stack.Screen name="HeightWeight" component={HeightWeightScreen} />
            <Stack.Screen name="Goal" component={GoalScreen} />
            <Stack.Screen name="TargetWeight" component={TargetWeightScreen} />
            <Stack.Screen name="Speed" component={SpeedScreen} />
            <Stack.Screen name="Diet" component={DietScreen} />
            <Stack.Screen name="Results" component={ResultsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </OnboardingProvider>
    </SafeAreaProvider>
  );
}
