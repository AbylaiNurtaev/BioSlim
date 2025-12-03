import { MealType } from '../services/api';

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export const isValidMealType = (value: any): value is MealType => {
  return MEAL_TYPES.includes(value);
};

export const getMealTypeByTime = (date: Date = new Date()): MealType => {
  const hour = date.getHours();

  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 18) return 'snack';
  return 'dinner';
};

