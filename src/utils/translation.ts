import { Language } from '../context/LanguageContext';

/**
 * Утилита для перевода текста с английского на язык пользователя
 * Использует бесплатный MyMemory Translation API
 */

const TRANSLATION_CACHE_KEY = 'translation_cache';
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 дней

interface TranslationCache {
  [key: string]: {
    translations: { [lang: string]: string };
    timestamp: number;
  };
}

let translationCache: TranslationCache = {};

// Загружаем кэш при инициализации
const loadCache = async () => {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    const cached = await AsyncStorage.getItem(TRANSLATION_CACHE_KEY);
    if (cached) {
      translationCache = JSON.parse(cached);
      // Очищаем устаревшие записи
      const now = Date.now();
      Object.keys(translationCache).forEach(key => {
        if (now - translationCache[key].timestamp > CACHE_EXPIRY) {
          delete translationCache[key];
        }
      });
    }
  } catch (error) {
    console.warn('Failed to load translation cache:', error);
  }
};

// Сохраняем кэш
const saveCache = async () => {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(translationCache));
  } catch (error) {
    console.warn('Failed to save translation cache:', error);
  }
};

// Инициализируем кэш
loadCache();

/**
 * Определяет, является ли текст английским
 */
const isEnglish = (text: string): boolean => {
  // Простая проверка: если текст содержит только латинские буквы и пробелы
  return /^[a-zA-Z0-9\s.,!?;:'"()-]+$/.test(text.trim());
};

/**
 * Получает код языка для API перевода
 */
const getLanguageCode = (language: Language): string => {
  switch (language) {
    case 'ru':
      return 'ru';
    case 'kz':
      return 'kk';
    case 'en':
    default:
      return 'en';
  }
};

/**
 * Переводит текст с английского на указанный язык
 * @param text - Текст для перевода
 * @param targetLanguage - Целевой язык
 * @returns Переведенный текст или оригинал, если перевод не нужен
 */
export const translateText = async (
  text: string,
  targetLanguage: Language
): Promise<string> => {
  if (!text || typeof text !== 'string') {
    return text || '';
  }

  const trimmedText = text.trim();
  if (!trimmedText) {
    return text;
  }

  // Если язык английский, не переводим
  if (targetLanguage === 'en') {
    return text;
  }

  // Проверяем, является ли текст английским
  // Если нет, возвращаем как есть (возможно, уже переведен)
  if (!isEnglish(trimmedText)) {
    return text;
  }

  // Проверяем кэш
  const cacheKey = `${trimmedText}_${targetLanguage}`;
  if (translationCache[cacheKey]) {
    const cached = translationCache[cacheKey];
    if (Date.now() - cached.timestamp < CACHE_EXPIRY) {
      return cached.translations[targetLanguage] || text;
    }
  }

  try {
    const targetLangCode = getLanguageCode(targetLanguage);
    const encodedText = encodeURIComponent(trimmedText);
    
    // Используем MyMemory Translation API (бесплатный, до 1000 запросов/день)
    const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=en|${targetLangCode}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.responseStatus === 200 && data.responseData?.translatedText) {
      const translated = data.responseData.translatedText;
      
      // Сохраняем в кэш
      translationCache[cacheKey] = {
        translations: {
          [targetLanguage]: translated,
        },
        timestamp: Date.now(),
      };
      saveCache();
      
      return translated;
    }
  } catch (error) {
    console.warn('Translation error:', error);
  }

  // Если перевод не удался, возвращаем оригинал
  return text;
};

/**
 * Переводит массив текстов
 */
export const translateArray = async (
  texts: string[],
  targetLanguage: Language
): Promise<string[]> => {
  if (!Array.isArray(texts)) {
    return texts;
  }

  const translations = await Promise.all(
    texts.map(text => translateText(text, targetLanguage))
  );

  return translations;
};

/**
 * Переводит объект рецепта
 */
export const translateRecipe = async (
  recipe: any,
  targetLanguage: Language
): Promise<any> => {
  if (!recipe) {
    return recipe;
  }

  const translated = { ...recipe };

  if (recipe.title) {
    translated.title = await translateText(recipe.title, targetLanguage);
  }

  if (recipe.description) {
    translated.description = await translateText(recipe.description, targetLanguage);
  }

  if (Array.isArray(recipe.ingredients)) {
    translated.ingredients = await translateArray(recipe.ingredients, targetLanguage);
  }

  if (Array.isArray(recipe.instructions)) {
    translated.instructions = await translateArray(recipe.instructions, targetLanguage);
  }

  if (recipe.goalFit) {
    translated.goalFit = await translateText(recipe.goalFit, targetLanguage);
  }

  return translated;
};

/**
 * Переводит массив рецептов
 */
export const translateRecipes = async (
  recipes: any[],
  targetLanguage: Language
): Promise<any[]> => {
  if (!Array.isArray(recipes)) {
    return recipes;
  }

  return Promise.all(
    recipes.map(recipe => translateRecipe(recipe, targetLanguage))
  );
};

