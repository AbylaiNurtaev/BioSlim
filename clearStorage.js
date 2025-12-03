// Утилита для очистки AsyncStorage
// Запустите в React Native Debugger или добавьте в код

import AsyncStorage from '@react-native-async-storage/async-storage';

// Очистить все данные
export const clearAllStorage = async () => {
  try {
    await AsyncStorage.clear();
    console.log('✅ AsyncStorage полностью очищен');
    return true;
  } catch (error) {
    console.error('❌ Ошибка при очистке:', error);
    return false;
  }
};

// Очистить только данные тренировок
export const clearWorkoutStorage = async () => {
  try {
    await AsyncStorage.multiRemove([
      'workout_no_program',
      'workout_week_data',
      'workout_week_timestamp',
      'generated_workouts',
      'workout_survey_data',
    ]);
    console.log('✅ Данные тренировок очищены');
    return true;
  } catch (error) {
    console.error('❌ Ошибка при очистке:', error);
    return false;
  }
};

// Очистить конкретные ключи
export const clearSpecificKeys = async (keys) => {
  try {
    await AsyncStorage.multiRemove(keys);
    console.log('✅ Ключи очищены:', keys);
    return true;
  } catch (error) {
    console.error('❌ Ошибка при очистке:', error);
    return false;
  }
};

// Показать все ключи в AsyncStorage
export const getAllKeys = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    console.log('📋 Все ключи в AsyncStorage:', keys);
    return keys;
  } catch (error) {
    console.error('❌ Ошибка при получении ключей:', error);
    return [];
  }
};

// Использование в консоли React Native Debugger:
// import { clearAllStorage, clearWorkoutStorage, getAllKeys } from './clearStorage';
// clearAllStorage(); // Очистить всё
// clearWorkoutStorage(); // Очистить только тренировки
// getAllKeys(); // Посмотреть все ключи

