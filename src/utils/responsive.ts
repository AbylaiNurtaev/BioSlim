import { Dimensions, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Базовые размеры (iPhone 14 Pro как референс)
const BASE_WIDTH = 393;
const BASE_HEIGHT = 852;

// Функция для масштабирования по ширине
export const scaleWidth = (size: number): number => {
  return (SCREEN_WIDTH / BASE_WIDTH) * size;
};

// Функция для масштабирования по высоте
export const scaleHeight = (size: number): number => {
  return (SCREEN_HEIGHT / BASE_HEIGHT) * size;
};

// Функция для масштабирования шрифтов (более консервативная)
export const scaleFont = (size: number): number => {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  const newSize = size * scale;
  
  // Ограничиваем минимальный и максимальный размер шрифта
  if (Platform.OS === 'ios') {
    return Math.max(12, Math.min(newSize, size * 1.2));
  }
  return newSize;
};

// Функция для адаптивных отступов (использует среднее между width и height scale)
export const scaleSize = (size: number): number => {
  const scale = Math.min(SCREEN_WIDTH / BASE_WIDTH, SCREEN_HEIGHT / BASE_HEIGHT);
  return size * scale;
};

// Функция для получения адаптивной высоты экрана (с учётом safe area)
export const getScreenHeight = (): number => {
  return SCREEN_HEIGHT;
};

// Функция для получения адаптивной ширины экрана
export const getScreenWidth = (): number => {
  return SCREEN_WIDTH;
};

// Проверка на маленькие экраны (iPhone SE и подобные)
export const isSmallScreen = (): boolean => {
  return SCREEN_WIDTH < 375;
};

// Проверка на очень маленькие экраны (iPhone SE первого поколения)
export const isVerySmallScreen = (): boolean => {
  return SCREEN_HEIGHT < 700 || SCREEN_WIDTH < 375;
};

// Проверка на большие экраны (iPhone Pro Max и подобные)
export const isLargeScreen = (): boolean => {
  return SCREEN_WIDTH >= 428;
};

// Проверка на средние экраны
export const isMediumScreen = (): boolean => {
  return SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 428;
};

// Адаптивный padding для контейнеров
export const getAdaptivePadding = (): number => {
  if (isSmallScreen()) {
    return scaleSize(16);
  } else if (isLargeScreen()) {
    return scaleSize(28);
  }
  return scaleSize(24);
};

// Адаптивный margin для карточек
export const getAdaptiveMargin = (): number => {
  if (isSmallScreen()) {
    return scaleSize(16);
  } else if (isLargeScreen()) {
    return scaleSize(28);
  }
  return scaleSize(24);
};

// Адаптивная высота карточек
export const getAdaptiveCardHeight = (baseHeight: number): number => {
  if (isSmallScreen()) {
    return scaleHeight(baseHeight * 0.9);
  } else if (isLargeScreen()) {
    return scaleHeight(baseHeight * 1.1);
  }
  return scaleHeight(baseHeight);
};

// Адаптивный размер иконок
export const getAdaptiveIconSize = (baseSize: number): number => {
  return scaleSize(baseSize);
};

// Адаптивный размер шрифта с учетом экрана
export const getAdaptiveFontSize = (baseSize: number): number => {
  if (isSmallScreen()) {
    return scaleFont(baseSize * 0.9);
  } else if (isLargeScreen()) {
    return scaleFont(baseSize * 1.1);
  }
  return scaleFont(baseSize);
};

// Адаптивный border radius
export const getAdaptiveBorderRadius = (baseRadius: number): number => {
  return scaleSize(baseRadius);
};

// Адаптивный gap между элементами
export const getAdaptiveGap = (baseGap: number): number => {
  if (isSmallScreen()) {
    return scaleSize(baseGap * 0.85);
  } else if (isLargeScreen()) {
    return scaleSize(baseGap * 1.15);
  }
  return scaleSize(baseGap);
};

// Адаптивная высота для элементов списка
export const getAdaptiveListItemHeight = (baseHeight: number): number => {
  if (isSmallScreen()) {
    return scaleHeight(baseHeight * 0.9);
  } else if (isLargeScreen()) {
    return scaleHeight(baseHeight * 1.1);
  }
  return scaleHeight(baseHeight);
};

export { SCREEN_WIDTH, SCREEN_HEIGHT };

