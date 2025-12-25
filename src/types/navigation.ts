import type { WorkoutExercise } from '../data/workoutPlan';

export type RootStackParamList = {
  // Auth & Onboarding
  Welcome: undefined;
  Register: undefined;
  Login: undefined;
  SignUp: undefined;
  Name: undefined;
  Gender: undefined;
  Workouts: undefined;
  Source: undefined;
  HeightWeight: undefined;
  Goal: undefined;
  TargetWeight: undefined;
  Speed: undefined;
  Diet: undefined;
  Results: undefined;
  
  // Main App
  Main: undefined;
  
  // Additional Screens
  SleepStress: undefined;
  Friends: undefined;
  AddMeal: undefined;
  Support: undefined;
  BodyTransform: { currentWeight: number };
  BodyTransformResult: {
    originalImage: string;
    transformedImage: string;
    currentWeight: number;
    targetWeight: number;
    weightDelta: number;
    direction: string;
  };
  WorkoutPlan: undefined;
  WorkoutDetail: { workoutId: string };
  ExerciseVideo: {
    exercise: WorkoutExercise;
    workoutTitle: string;
    workoutDate?: string | null;
  };
};

export type MainTabParamList = {
  Notes: undefined;
  Nutrition: undefined;
  Workouts: undefined;
  Profile: undefined;
};

