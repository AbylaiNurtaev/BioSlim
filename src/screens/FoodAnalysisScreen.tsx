import React, { useEffect, useMemo, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, TextInput, Modal, Platform, InteractionManager, LayoutAnimation, UIManager, Share, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Plus, Check, Edit2, Scale, Flame, Pencil } from 'lucide-react-native';
import { COLORS } from '../constants/colors';
import { FoodAnalysis, MealType, NutritionEntry, NutritionLogInput, apiService } from '../services/api';
import { getMealTypeByTime, isValidMealType } from '../utils/mealType';
import { useNutrition } from '../context/NutritionContext';
import { useOnboarding } from '../context/OnboardingContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { useLanguage } from '../context/LanguageContext';
import { translateText } from '../utils/translation';
import * as Sharing from 'expo-sharing';

interface FoodAnalysisScreenProps {
  navigation: any;
  route: {
    params: {
      analysisData: { foodAnalysis: FoodAnalysis } | FoodAnalysis;
      imageUri: string | null;
      mealType?: string;
      date?: string;
    };
  };
}

// 💥 Усиленная функция декодирования 💥
const decodeIfEncoded = (value: string): string => {
  if (!value) return '';
  let result = value;
  try {
    // Проверяем, похоже ли значение на URI-encoded строку
    // Повторяем декодирование, пока находятся закодированные символы (для двойного кодирования)
    while (/%[0-9A-Fa-f]{2}/i.test(result)) {
      const decoded = decodeURIComponent(result);
      if (decoded === result) {
          break; // Если ничего не изменилось, останавливаем
      }
      result = decoded;
    }
    return result;
  } catch (e) {
    console.warn('Decoding failed for:', value, e);
    return value; // Возвращаем исходное значение при ошибке
  }
};

const normalizeFoodAnalysis = (fa: FoodAnalysis): FoodAnalysis => ({
  ...fa,
  // Применяем декодирование сразу при нормализации данных
  identifiedFood: decodeIfEncoded(fa?.identifiedFood || ''), 
});

// Разрешаем анимации лейаута на Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FoodAnalysisScreen: React.FC<FoodAnalysisScreenProps> = ({ navigation, route }) => {
  const { analysisData, imageUri, mealType: routeMealType, date } = route.params;
  const { authToken } = useOnboarding();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const [translatedFoodName, setTranslatedFoodName] = React.useState<string>('');
  const {
    addNutritionEntry,
    updateNutritionEntry,
    getNutritionByDate,
    findEntry,
  } = useNutrition();
  
  // Исправление для Android: отслеживаем инициализацию insets
  // Это предотвращает растягивание экрана на полную высоту при первом запуске
  // ВАЖНО: проверяем, что insets были обновлены хотя бы один раз
  // Используем состояние для условного рендеринга, чтобы не нарушать правила хуков
  const [isInsetsReady, setIsInsetsReady] = useState(Platform.OS !== 'android');
  const prevInsets = useRef({ top: 0, bottom: 0 });
  
  useEffect(() => {
    if (Platform.OS === 'android') {
      // Проверяем, что insets были обновлены (изменились с начальных значений)
      // Это означает, что SafeAreaProvider инициализировал insets
      const hasChanged = insets.top !== prevInsets.current.top || insets.bottom !== prevInsets.current.bottom;
      
      if (hasChanged) {
        prevInsets.current = { top: insets.top, bottom: insets.bottom };
        // Даем небольшую задержку, чтобы убедиться, что layout пересчитан
        const timer = setTimeout(() => {
          setIsInsetsReady(true);
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [insets.top, insets.bottom]);

  // Проверяем структуру данных - может быть вложенная или прямая структура
  let initialFoodAnalysis: FoodAnalysis;

  if (analysisData && 'foodAnalysis' in analysisData) {
    initialFoodAnalysis = analysisData.foodAnalysis;
  } else {
    initialFoodAnalysis = analysisData as FoodAnalysis;
  }

  if (!initialFoodAnalysis || !initialFoodAnalysis.nutritionFactsPerPortion) {
    console.error('Invalid data structure:', analysisData);
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ padding: 24, justifyContent: 'center', alignItems: 'center', flex: 1 }}>
          <Text style={{ fontSize: 18, color: '#EF4444' }}>{t('foodAnalysis.dataError') as string}</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
            <Text style={{ color: '#414D54' }}>{t('foodAnalysis.back') as string}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // --- Вычисление начальных значений ---
  const decodedInitialName = decodeIfEncoded(initialFoodAnalysis.identifiedFood);
  const mealTypeNormalized: MealType = useMemo(() => {
    if (isValidMealType(routeMealType)) {
      return routeMealType as MealType;
    }
    return getMealTypeByTime();
  }, [routeMealType]);
  // --- Конец вычисления начальных значений ---

  const [foodAnalysis, setFoodAnalysis] = useState<FoodAnalysis>(
    normalizeFoodAnalysis(initialFoodAnalysis) // Начальная нормализация (декодирование)
  );
  const [viewMode, setViewMode] = useState<'portion' | '100g'>('portion');
  const [isSaving, setIsSaving] = useState(false);
  const [isCheckingExisting, setIsCheckingExisting] = useState(false);
  const [existingEntry, setExistingEntry] = useState<NutritionEntry | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<MealType>(mealTypeNormalized);
  const [showMealTypeSelector, setShowMealTypeSelector] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const shareImageRef = useRef<View>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);

  // Состояния для редактирования
  const [editedName, setEditedName] = useState(decodedInitialName);
  const [editedPortion, setEditedPortion] = useState(foodAnalysis.portionSize || '');
  const [editedCalories, setEditedCalories] = useState(foodAnalysis.nutritionFactsPerPortion?.calories || '');
  const [editedProtein, setEditedProtein] = useState(foodAnalysis.nutritionFactsPerPortion?.protein || '');
  const [editedFat, setEditedFat] = useState(foodAnalysis.nutritionFactsPerPortion?.fat || '');
  const [editedCarbs, setEditedCarbs] = useState(foodAnalysis.nutritionFactsPerPortion?.carbs || '');
  const [isNameExpanded, setIsNameExpanded] = useState(false);

  const nutritionData = useMemo(() => {
    const data = viewMode === 'portion'
      ? foodAnalysis.nutritionFactsPerPortion
      : foodAnalysis.nutritionFactsPer100g;

    // Убеждаемся, что data не null/undefined
    return (data || foodAnalysis.nutritionFactsPerPortion || {}) as any;
  }, [viewMode, foodAnalysis]);

  const normalizedDate = useMemo(() => {
    if (date) {
      return date;
    }
    // Используем локальную дату вместо UTC для корректной работы в разных часовых поясах
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, [date]);


  useEffect(() => {
    setSelectedMealType(mealTypeNormalized);
  }, [mealTypeNormalized]);

  // Получаем размеры изображения для сохранения пропорций
  useEffect(() => {
    if (imageUri) {
      Image.getSize(
        imageUri,
        (width, height) => {
          setImageDimensions({ width, height });
        },
        (error) => {
          console.error('Error getting image size:', error);
          // Fallback на стандартные размеры
          setImageDimensions({ width: 400, height: 320 });
        }
      );
    }
  }, [imageUri]);

  // Улучшенная логика перевода
  useEffect(() => {
    const translateFoodName = async () => {
      // Используем оригинальное, но декодированное название
      const originalName = decodeIfEncoded(foodAnalysis?.identifiedFood || '');
      if (originalName && language) {
        try {
          const translated = await translateText(originalName, language);
          // Устанавливаем перевод, только если он не пустой и не равен оригиналу
          if (translated && translated.toLowerCase() !== originalName.toLowerCase()) {
            setTranslatedFoodName(translated);
          } else {
            // Если перевод не удался или вернул то же самое, очищаем
            setTranslatedFoodName('');
          }
        } catch (error) {
          console.error('Translation failed:', error);
          setTranslatedFoodName(''); // Очищаем при ошибке
        }
      } else {
        setTranslatedFoodName('');
      }
    };
    translateFoodName();
  }, [foodAnalysis?.identifiedFood, language]);


  useEffect(() => {
    let isMounted = true;

    const loadExistingEntry = async () => {
      try {
        setIsCheckingExisting(true);

        if (!isMounted) {
          return;
        }

        const lookupMealType = isValidMealType(selectedMealType)
          ? selectedMealType
          : getMealTypeByTime();

        const found = findEntry(
          normalizedDate,
          lookupMealType,
          foodAnalysis.identifiedFood
        );

        setExistingEntry(found || null);
      } catch (error) {
        console.warn('Failed to load existing nutrition entry:', error);
        if (isMounted) {
          setExistingEntry(null);
        }
      } finally {
        if (isMounted) {
          setIsCheckingExisting(false);
        }
      }
    };

    loadExistingEntry();

    return () => {
      isMounted = false;
    };
  }, [getNutritionByDate, findEntry, normalizedDate, mealTypeNormalized, foodAnalysis.identifiedFood, selectedMealType]);

  // Функция для анализа по тексту
  const handleAnalyzeText = async (text: string, preserveName?: string) => {
    if (!authToken) {
      Alert.alert(t('foodAnalysis.error') as string, t('login.connectionError') as string);
      return;
    }

    setIsAnalyzing(true);

    try {
      const result = await apiService.analyzeFoodText(authToken, text.trim(), language);

      if (result.success && result.data) {
        const payload: any = result.data as any;
        const foodData = payload?.data || result.data;
        const newAnalysisRaw = 'foodAnalysis' in foodData ? foodData.foodAnalysis : (foodData as FoodAnalysis);
        
        // 💥 Используем normalizeFoodAnalysis для декодирования входящих данных
        const newAnalysis = normalizeFoodAnalysis(newAnalysisRaw); 

        // Если пользователь явно редактировал название, сохраняем его введенное название
        if (preserveName) {
          // Имя, введенное пользователем, уже должно быть чистым, но декодируем на всякий случай
          newAnalysis.identifiedFood = decodeIfEncoded(preserveName); 
        }

        console.log('🔍 Результат анализа текста:', {
          identifiedFood: newAnalysis.identifiedFood,
          portionSize: newAnalysis.portionSize,
          nutritionFactsPerPortion: newAnalysis.nutritionFactsPerPortion
        });

        setFoodAnalysis(newAnalysis);

        // Переводим название еды на язык пользователя (обновленная логика)
        if (newAnalysis.identifiedFood) {
          try {
            const translated = await translateText(newAnalysis.identifiedFood, language);
            console.log('🌐 Перевод:', { original: newAnalysis.identifiedFood, translated });
            if (translated && translated.toLowerCase() !== newAnalysis.identifiedFood.toLowerCase()) {
              setTranslatedFoodName(translated);
            } else {
              setTranslatedFoodName('');
            }
          } catch (e) {
            console.error('Translation error during re-analysis:', e);
            setTranslatedFoodName('');
          }
        }

        // Обновляем значения в форме редактирования
        setEditedName(decodeIfEncoded(newAnalysis.identifiedFood));
        setEditedPortion(String(newAnalysis.portionSize || ''));
        setEditedCalories(String(newAnalysis.nutritionFactsPerPortion?.calories || ''));
        setEditedProtein(String(newAnalysis.nutritionFactsPerPortion?.protein || ''));
        setEditedFat(String(newAnalysis.nutritionFactsPerPortion?.fat || ''));
        setEditedCarbs(String(newAnalysis.nutritionFactsPerPortion?.carbs || ''));
        // Закрываем модальное окно после успешного анализа
        setIsEditing(false);
      } else {
        Alert.alert(
          t('foodAnalysis.error') as string,
          result.error || (t('foodAnalysis.analysisErrorDesc') as string)
        );
      }
    } catch (error: any) {
      Alert.alert(t('foodAnalysis.error') as string, t('foodAnalysis.analysisError') as string);
      console.error('Text analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Функция для сохранения изменений
  const handleSaveEdit = () => {
    const cleanEditedName = decodeIfEncoded(editedName.trim()); // 💥 Убеждаемся, что имя чистое
    const nameChanged = cleanEditedName !== foodAnalysis.identifiedFood.trim();
    const portionChanged = editedPortion !== (foodAnalysis.portionSize || '');
    const caloriesChanged = editedCalories !== (foodAnalysis.nutritionFactsPerPortion?.calories || '');
    const proteinChanged = editedProtein !== (foodAnalysis.nutritionFactsPerPortion?.protein || '');
    const fatChanged = editedFat !== (foodAnalysis.nutritionFactsPerPortion?.fat || '');
    const carbsChanged = editedCarbs !== (foodAnalysis.nutritionFactsPerPortion?.carbs || '');

    // Если изменилось только название - отправляем запрос к AI, но сохраняем введенное пользователем название
    if (nameChanged && !portionChanged && !caloriesChanged && !proteinChanged && !fatChanged && !carbsChanged) {
      // Имя будет сохранено в новой аналитике, а затем переведено через useEffect
      handleAnalyzeText(cleanEditedName, cleanEditedName);
      return;
    }

    // Если изменились другие параметры - просто обновляем локально
    const portionGrams = parseToNumber(editedPortion) || parseToNumber(foodAnalysis.portionSize) || 100;
    const oldPortionGrams = parseToNumber(foodAnalysis.portionSize) || 100;

    // Пересчитываем значения на 100г
    const calculatePer100g = (value: string) => {
      const num = parseToNumber(value);
          if (portionGrams === 0) return String(Math.round(num * 100) / 100);
          const per100g = (num / portionGrams) * 100; 
      return String(Math.round(per100g * 100) / 100);
    };

    const updatedAnalysis: FoodAnalysis = {
      ...foodAnalysis,
      identifiedFood: cleanEditedName, // Используем декодированное и чистое имя
      portionSize: editedPortion,
      nutritionFactsPerPortion: {
        ...foodAnalysis.nutritionFactsPerPortion,
        calories: editedCalories,
        protein: editedProtein,
        fat: editedFat,
        carbs: editedCarbs,
        fiber: foodAnalysis.nutritionFactsPerPortion?.fiber || '',
        sugar: foodAnalysis.nutritionFactsPerPortion?.sugar || '',
        sodium: foodAnalysis.nutritionFactsPerPortion?.sodium || '',
        cholesterol: foodAnalysis.nutritionFactsPerPortion?.cholesterol || '',
      },
      nutritionFactsPer100g: {
        ...foodAnalysis.nutritionFactsPer100g,
        calories: calculatePer100g(editedCalories),
        protein: calculatePer100g(editedProtein),
        fat: calculatePer100g(editedFat),
        carbs: calculatePer100g(editedCarbs),
        fiber: foodAnalysis.nutritionFactsPer100g?.fiber || '',
        sugar: foodAnalysis.nutritionFactsPer100g?.sugar || '',
        sodium: foodAnalysis.nutritionFactsPer100g?.sodium || '',
        cholesterol: foodAnalysis.nutritionFactsPer100g?.cholesterol || '',
      },
    };

    setFoodAnalysis(updatedAnalysis);
    // Обновляем значения в форме редактирования 
    setEditedName(decodeIfEncoded(updatedAnalysis.identifiedFood));
    setEditedPortion(updatedAnalysis.portionSize || '');
    setEditedCalories(updatedAnalysis.nutritionFactsPerPortion?.calories || '');
    setEditedProtein(updatedAnalysis.nutritionFactsPerPortion?.protein || '');
    setEditedFat(updatedAnalysis.nutritionFactsPerPortion?.fat || '');
    setEditedCarbs(updatedAnalysis.nutritionFactsPerPortion?.carbs || '');
    setIsEditing(false);
  };

  const parseToNumber = (value: any): number => {
    if (value === undefined || value === null) return 0;
    const raw = String(value).replace(',', '.');
    const parsed = parseFloat(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const buildNotes = () => {
    // Используем исходное/переведенное название в заметках для ясности
    const foodName = translatedFoodName || decodeIfEncoded(foodAnalysis.identifiedFood);

    const hints = Array.isArray(foodAnalysis.additionalNotes)
      ? foodAnalysis.additionalNotes.filter(Boolean)
      : [];

    const summaryParts = [] as string[];

    // В заметках используем данные порции
    const portionData = (foodAnalysis.nutritionFactsPerPortion || nutritionData || {}) as any;

    if (foodAnalysis.portionSize) {
      summaryParts.push(`${t('foodAnalysis.portion') as string} ${foodAnalysis.portionSize} ${t('notes.gramsUnit')}`);
    }

    const caloriesText = portionData?.calories
      ? `${t('foodAnalysis.calories') as string} ${parseToNumber(portionData.calories)} ${t('nutrition.caloriesUnit')}`
      : null;
    if (caloriesText) {
      summaryParts.push(caloriesText);
    }

    const macrosBrief = [
      { label: t('foodAnalysis.proteinShort') as string, value: portionData?.protein },
      { label: t('foodAnalysis.fatShort') as string, value: portionData?.fat },
      { label: t('foodAnalysis.carbsShort') as string, value: portionData?.carbs },
    ]
      .map((macro) => {
        const parsed = parseToNumber(macro.value);
        return parsed ? `${macro.label} ${parsed}${t('notes.gramsUnit')}` : null;
      })
      .filter(Boolean)
      .join(' · ');

    if (macrosBrief) {
      summaryParts.push(macrosBrief);
    }

    // Добавляем название блюда первым
    const summaryText = summaryParts.join(' • ');

    const notesPayload = [foodName, summaryText, ...hints].filter(Boolean);
    if (notesPayload.length === 0) {
      return undefined;
    }

    return notesPayload.join('\n');
  };

  const handleSaveMeal = async () => {
    if (isSaving) {
      return;
    }

    const portionGrams = parseToNumber(foodAnalysis.portionSize);
    const portionData = (foodAnalysis.nutritionFactsPerPortion || {}) as any;

    const mealTypeToSave = isValidMealType(selectedMealType)
      ? selectedMealType
      : getMealTypeByTime();

    const payload: NutritionLogInput = {
      date: normalizedDate,
      mealType: mealTypeToSave,
      // В качестве имени для записи используем исходное название (оно уже декодировано и чистое)
      mealName: foodAnalysis.identifiedFood || (t('foodAnalysis.dish') as string), 
      grams: portionGrams,
      calories: parseToNumber(portionData?.calories),
      protein: parseToNumber(portionData?.protein),
      fat: parseToNumber(portionData?.fat),
      carbs: parseToNumber(portionData?.carbs),
      fiber: parseToNumber(portionData?.fiber),
      sugar: parseToNumber(portionData?.sugar),
      notes: buildNotes(),
    };

    setIsSaving(true);

    try {
      const result = existingEntry
        ? await updateNutritionEntry(existingEntry._id, payload, { date: normalizedDate })
        : await addNutritionEntry(payload);

      if (result.success) {
        setIsSaved(true);
        
        // Проверяем, является ли дата прошлой (не сегодняшней)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const entryDate = new Date(normalizedDate + 'T00:00:00');
        entryDate.setHours(0, 0, 0, 0);
        const isPastDate = entryDate < today;
        
        // Если еда добавлена за прошлую дату, показываем попап
        if (isPastDate) {
          const formattedDate = entryDate.toLocaleDateString(
            language === 'en' ? 'en-US' : language === 'kz' ? 'kk-KZ' : 'ru-RU',
            {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }
          );
          
          const successMessage = String(t('foodAnalysis.addedToPastDate') || 'Еда успешно добавлена в дневник за {date}').replace('{date}', formattedDate);
          
          Alert.alert(
            String(t('foodAnalysis.success') || 'Успешно!'),
            successMessage,
            [
              {
                text: 'OK',
                onPress: () => {
                  // Всегда переходим на сегодняшнюю дату
                  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                  navigation.navigate('Main', {
                    screen: 'Nutrition',
                    params: { targetDate: todayKey },
                  });
                },
              },
            ]
          );
        } else {
          // Если сегодняшняя дата, просто переходим без попапа
          const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          navigation.navigate('Main', {
            screen: 'Nutrition',
            params: { targetDate: todayKey },
          });
        }
      } else {
        Alert.alert(t('foodAnalysis.error') as string, result.error || (t('foodAnalysis.errorDesc') as string));
      }
    } catch (error: any) {
      console.error('Ошибка сохранения блюда:', error);
      Alert.alert(t('foodAnalysis.error') as string, t('foodAnalysis.saveError') as string);
    } finally {
      setIsSaving(false);
    }
  };

  const handleShareToStories = async () => {
    if (!imageUri) {
      Alert.alert(t('foodAnalysis.error') as string, 'Нет изображения для шаринга');
      return;
    }

    setIsSharing(true);

    try {
      const displayName = translatedFoodName || decodeIfEncoded(foodAnalysis.identifiedFood);
      const portionData = (foodAnalysis.nutritionFactsPerPortion || {}) as any;
      const calories = parseToNumber(portionData?.calories);
      const protein = parseToNumber(portionData?.protein);
      const fat = parseToNumber(portionData?.fat);
      const carbs = parseToNumber(portionData?.carbs);

      // Используем react-native-view-shot для создания скриншота с текстом
      let shareUri = imageUri;
      try {
        const { captureRef } = require('react-native-view-shot');
        if (shareImageRef.current) {
          // Вычисляем высоту для шаринга
          const screenWidth = Dimensions.get('window').width;
          let shareImageHeight = 320;
          if (imageDimensions) {
            const aspectRatio = imageDimensions.height / imageDimensions.width;
            shareImageHeight = screenWidth * aspectRatio;
            if (shareImageHeight > 800) shareImageHeight = 800;
            if (shareImageHeight < 400) shareImageHeight = 400;
          }
          
          // Обновляем размеры скрытого View
          shareImageRef.current.setNativeProps({
            style: {
              width: screenWidth,
              height: shareImageHeight,
            }
          });
          
          // Небольшая задержка для рендеринга
          await new Promise(resolve => setTimeout(resolve, 150));
          
          shareUri = await captureRef(shareImageRef.current, {
            format: 'jpg',
            quality: 0.9,
            result: 'tmpfile',
          });
        }
      } catch (error) {
        console.error('Error capturing view:', error);
        // Используем оригинальное изображение как fallback
        shareUri = imageUri;
      }

      // Проверяем, доступен ли Sharing
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(shareUri);
      } else {
        // Fallback на встроенный Share API
        await Share.share({
          url: shareUri,
          message: `${displayName}\n${calories} ккал\nБелки: ${protein}г | Жиры: ${fat}г | Углеводы: ${carbs}г`,
        });
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert(t('foodAnalysis.error') as string, 'Не удалось поделиться изображением');
    } finally {
      setIsSharing(false);
    }
  };

  const renderImageHeader = () => {
    // Если нет изображения (ручной ввод), не показываем заголовок с картинкой
    if (!imageUri) {
      return null;
    }

    const displayName = translatedFoodName || decodeIfEncoded(foodAnalysis.identifiedFood);
    const portionData = (foodAnalysis.nutritionFactsPerPortion || {}) as any;
    const calories = parseToNumber(portionData?.calories);
    const protein = parseToNumber(portionData?.protein);
    const fat = parseToNumber(portionData?.fat);
    const carbs = parseToNumber(portionData?.carbs);

    const screenWidth = Dimensions.get('window').width;
    // Для отображения - фиксированная высота (обрезаем)
    const displayHeight = 320;
    // Для шаринга - используем полную высоту изображения
    let shareImageHeight = 320;
    if (imageDimensions) {
      const aspectRatio = imageDimensions.height / imageDimensions.width;
      shareImageHeight = screenWidth * aspectRatio;
      // Ограничиваем максимальную высоту для шаринга
      if (shareImageHeight > 800) {
        shareImageHeight = 800;
      }
      // Ограничиваем минимальную высоту
      if (shareImageHeight < 400) {
        shareImageHeight = 400;
      }
    }

    return (
      <View style={styles.imageContainer}>
        {/* Оригинальное изображение для отображения (обрезаем по высоте) */}
        <View style={[styles.imageWrapper, { height: displayHeight }]}>
          {imageUri && (
            <Image 
              source={{ uri: imageUri }} 
              style={styles.foodImage}
              resizeMode="cover"
            />
          )}
        </View>

        {/* Скрытый View для создания скриншота с текстом (не виден пользователю, находится вне экрана) */}
        <View 
          ref={shareImageRef} 
          collapsable={false} 
          style={[styles.shareImageContainer, { 
            position: 'absolute', 
            left: -screenWidth * 2, // Выносим за пределы экрана
            top: 0,
            width: screenWidth, 
            height: shareImageHeight,
            opacity: 1, // Делаем видимым для view-shot, но вне экрана
          }]}
          pointerEvents="none"
        >
          {imageUri && (
            <Image 
              source={{ uri: imageUri }} 
              style={[styles.shareFoodImage, { width: screenWidth, height: shareImageHeight }]} 
              resizeMode="cover"
            />
          )}
          
          {/* Наложение текста поверх изображения */}
          <View style={[styles.shareTextOverlay, { width: screenWidth, height: shareImageHeight }]}>
            {/* Ккал и БЖУ в одном контейнере, центрированы */}
            <View style={styles.shareTopCenter}>
              {/* Ккал в одну строку */}
              <View style={styles.shareCaloriesRow}>
                <Text style={styles.shareCaloriesValue}>{calories}</Text>
                <Text style={styles.shareCaloriesLabel}>ккал</Text>
              </View>
              
              {/* БЖУ под ккал, в ряд */}
              <View style={styles.shareMacrosRow}>
                <View style={styles.shareMacroItem}>
                  <Text style={styles.shareMacroValue}>{carbs.toFixed(1)}</Text>
                  <Text style={styles.shareMacroLabel}>Углеводы</Text>
                </View>
                <View style={styles.shareMacroItem}>
                  <Text style={styles.shareMacroValue}>{protein.toFixed(1)}</Text>
                  <Text style={styles.shareMacroLabel}>Белки</Text>
                </View>
                <View style={styles.shareMacroItem}>
                  <Text style={styles.shareMacroValue}>{fat.toFixed(1)}</Text>
                  <Text style={styles.shareMacroLabel}>Жиры</Text>
                </View>
              </View>
            </View>
            
            {/* Название приложения внизу */}
            <View style={styles.shareAppHeader}>
              <Text style={styles.shareAppName}>BioSlim - AI Calorie Tracker</Text>
            </View>
          </View>
        </View>

        {/* Кнопка назад */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <View style={styles.backButtonCircle}>
            <Text style={styles.backButtonText}>←</Text>
          </View>
        </TouchableOpacity>

        {/* Кнопка поделиться в Stories */}
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShareToStories}
          disabled={isSharing}
          activeOpacity={0.9}
        >
          <BlurView
            intensity={70}
            tint="light"
            style={styles.shareButtonBlur}
          >
            <View style={styles.shareButtonContent}>
              <View style={styles.shareButtonIconContainer}>
                <Image 
                  source={require('../../assets/icons/Instagram-Logo-Free-Pictures-png.png')} 
                  style={styles.shareButtonIcon}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.shareButtonText}>Поделиться</Text>
            </View>
          </BlurView>
        </TouchableOpacity>
      </View>
    );
  };

  const renderMacronutrients = () => {
    const displayName = translatedFoodName || decodeIfEncoded(foodAnalysis.identifiedFood);

    const toggleName = () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsNameExpanded(prev => !prev);
    };

    return (
    <View style={styles.section}>
      {/* Основная информационная карта */}
      <View style={styles.mainInfoCard}>
        <View style={styles.foodNameSection}>
          <TouchableOpacity activeOpacity={0.8} onPress={toggleName} style={{ flex: 1 }}>
            <Text
              style={styles.foodNameText}
              numberOfLines={isNameExpanded ? undefined : 2}
              ellipsizeMode="tail"
            >
              {displayName}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => {
              // Обновляем значения редактирования из текущего foodAnalysis
              // Используем переведенное название если есть, иначе оригинальное
              const nameToEdit = translatedFoodName || decodeIfEncoded(foodAnalysis.identifiedFood);
              setEditedName(nameToEdit);
              setEditedPortion(String(foodAnalysis.portionSize || ''));
              setEditedCalories(String(foodAnalysis.nutritionFactsPerPortion?.calories || ''));
              setEditedProtein(String(foodAnalysis.nutritionFactsPerPortion?.protein || ''));
              setEditedFat(String(foodAnalysis.nutritionFactsPerPortion?.fat || ''));
              setEditedCarbs(String(foodAnalysis.nutritionFactsPerPortion?.carbs || ''));
              console.log('📝 Открытие редактирования:', {
                name: nameToEdit,
                portion: foodAnalysis.portionSize,
                calories: foodAnalysis.nutritionFactsPerPortion?.calories,
                protein: foodAnalysis.nutritionFactsPerPortion?.protein,
                fat: foodAnalysis.nutritionFactsPerPortion?.fat,
                carbs: foodAnalysis.nutritionFactsPerPortion?.carbs
              });
              setIsEditing(true);
            }}
          >
            <Edit2 size={16} color="#F97316" strokeWidth={2} />
            <Text style={styles.editButtonText}>{t('foodAnalysis.edit') as string}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>{t('foodAnalysis.portion') as string}</Text>
            <View style={styles.statValueContainer}>
              <Text style={styles.statIcon}>⚖️</Text>
              <Text style={styles.statValue}>{foodAnalysis.portionSize || '0'}{t('notes.gramsUnit')}</Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>{t('foodAnalysis.calories') as string}</Text>
            <View style={styles.statValueContainer}>
              <Text style={styles.statIcon}>🔥</Text>
              <Text style={styles.statValue}>{parseToNumber(nutritionData.calories)} {t('nutrition.caloriesUnit')}</Text>
            </View>
          </View>
        </View>

        {/* Переключатель порция/100г */}
        <View style={styles.toggleContainerNew}>
          <TouchableOpacity
            style={[
              styles.toggleButtonNew,
              viewMode === 'portion' && styles.toggleButtonActiveNew
            ]}
            onPress={() => setViewMode('portion')}
          >
            <Text style={[
              styles.toggleTextNew,
              viewMode === 'portion' && styles.toggleTextActiveNew
            ]}>
              {t('foodAnalysis.portion') as string}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleButtonNew,
              viewMode === '100g' && styles.toggleButtonActiveNew
            ]}
            onPress={() => setViewMode('100g')}
          >
            <Text style={[
              styles.toggleTextNew,
              viewMode === '100g' && styles.toggleTextActiveNew
            ]}>
              {t('foodAnalysis.per100g') as string}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Макронутриенты - компактно в одну строку */}
      <View style={styles.macroRow}>
        <View style={styles.macroItem}>
          <Image source={require('../../assets/meat.png')} style={styles.macroIconImage} />
          <Text style={styles.macroLabelCompact}>{t('foodAnalysis.protein') as string}</Text>
          <Text style={styles.macroValueCompact}>{parseToNumber(nutritionData.protein)}{t('notes.gramsUnit')}</Text>
        </View>
        <View style={styles.macroDivider} />
        <View style={styles.macroItem}>
          <Image source={require('../../assets/avocado.png')} style={styles.macroIconImage} />
          <Text style={styles.macroLabelCompact}>{t('foodAnalysis.fat') as string}</Text>
          <Text style={styles.macroValueCompact}>{parseToNumber(nutritionData.fat)}{t('notes.gramsUnit')}</Text>
        </View>
        <View style={styles.macroDivider} />
        <View style={styles.macroItem}>
          <Image source={require('../../assets/bread.png')} style={styles.macroIconImage} />
          <Text style={styles.macroLabelCompact}>{t('foodAnalysis.carbs') as string}</Text>
          <Text style={styles.macroValueCompact}>{parseToNumber(nutritionData.carbs)}{t('notes.gramsUnit')}</Text>
        </View>
      </View>
    </View>
  );
  };

  const renderDetailedNutrition = () => (
    <View style={styles.section}>
      <View style={styles.detailsRow}>
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.fiber') as string}</Text>
          <Text style={styles.detailValueCompact}>{parseToNumber(nutritionData.fiber)}{t('notes.gramsUnit')}</Text>
        </View>
        <View style={styles.detailDivider} />
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.sugar') as string}</Text>
          <Text style={styles.detailValueCompact}>{parseToNumber(nutritionData.sugar)}{t('notes.gramsUnit')}</Text>
        </View>
        <View style={styles.detailDivider} />
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.sodium') as string}</Text>
          <Text style={styles.detailValueCompact}>{parseToNumber(nutritionData.sodium)}{t('notes.mgUnit')}</Text>
        </View>
        <View style={styles.detailDivider} />
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.cholesterol') as string}</Text>
          <Text style={styles.detailValueCompact}>{parseToNumber(nutritionData.cholesterol)}{t('notes.mgUnit')}</Text>
        </View>
      </View>
    </View>
  );

  const renderEditModal = () => (
    <Modal
      visible={isEditing}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setIsEditing(false)}
    >
      <View style={styles.modalOverlay}>
      <View style={[styles.modalContent, { paddingBottom: modalContentPaddingBottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('foodAnalysis.edit') as string}</Text>
            <TouchableOpacity onPress={() => setIsEditing(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={{ paddingBottom: modalScrollPaddingBottom }}
          >
            {isAnalyzing ? (
              <View style={styles.skeletonContainer}>
                {/* Скелетон */}
                <SkeletonLoader width="100%" height={80} borderRadius={12} style={{ marginBottom: 20 }} />
                <SkeletonLoader width="100%" height={20} borderRadius={8} style={{ marginBottom: 8 }} />
                <SkeletonLoader width="100%" height={48} borderRadius={12} style={{ marginBottom: 20 }} />
                <SkeletonLoader width="100%" height={20} borderRadius={8} style={{ marginBottom: 8 }} />
                <SkeletonLoader width="100%" height={48} borderRadius={12} style={{ marginBottom: 20 }} />
                <SkeletonLoader width="100%" height={20} borderRadius={8} style={{ marginBottom: 8 }} />
                <SkeletonLoader width="100%" height={48} borderRadius={12} style={{ marginBottom: 20 }} />
                <SkeletonLoader width="100%" height={20} borderRadius={8} style={{ marginBottom: 8 }} />
                <SkeletonLoader width="100%" height={48} borderRadius={12} style={{ marginBottom: 20 }} />
                <SkeletonLoader width="100%" height={20} borderRadius={8} style={{ marginBottom: 8 }} />
                <SkeletonLoader width="100%" height={48} borderRadius={12} style={{ marginBottom: 20 }} />
                <SkeletonLoader width="100%" height={56} borderRadius={16} style={{ marginBottom: 40 }} />
              </View>
            ) : (
              <>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>{t('foodAnalysis.name') as string}</Text>
                  <TextInput
                    style={styles.editTextarea}
                    value={editedName}
                    onChangeText={setEditedName}
                    placeholder={t('foodAnalysis.name') as string}
                    multiline={true}
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                <View style={styles.editField}>
                  <View style={styles.editLabelRow}>
                    <Scale size={18} color="#111214" strokeWidth={2} />
                    <Text style={styles.editLabel}>{t('foodAnalysis.portionSize') as string} (г)</Text>
                  </View>
                  <TextInput
                    style={styles.editInput}
                    value={editedPortion}
                    onChangeText={setEditedPortion}
                    placeholder={t('foodAnalysis.portion') as string}
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.editField}>
                  <View style={styles.editLabelRow}>
                    <Flame size={18} color="#111214" strokeWidth={2} />
                    <Text style={styles.editLabel}>{t('foodAnalysis.calories') as string} (ккал)</Text>
                  </View>
                  <TextInput
                    style={styles.editInput}
                    value={editedCalories}
                    onChangeText={setEditedCalories}
                    placeholder={t('foodAnalysis.calories') as string}
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.editField}>
                  <View style={styles.editLabelRow}>
                    <Image source={require('../../assets/meat.png')} style={styles.editIconImage} />
                    <Text style={styles.editLabel}>{t('foodAnalysis.protein') as string} (г)</Text>
                  </View>
                  <TextInput
                    style={styles.editInput}
                    value={editedProtein}
                    onChangeText={setEditedProtein}
                    placeholder={t('foodAnalysis.protein') as string}
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.editField}>
                  <View style={styles.editLabelRow}>
                    <Image source={require('../../assets/avocado.png')} style={styles.editIconImage} />
                    <Text style={styles.editLabel}>{t('foodAnalysis.fat') as string} (г)</Text>
                  </View>
                  <TextInput
                    style={styles.editInput}
                    value={editedFat}
                    onChangeText={setEditedFat}
                    placeholder={t('foodAnalysis.fat') as string}
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.editField}>
                  <View style={styles.editLabelRow}>
                    <Image source={require('../../assets/bread.png')} style={styles.editIconImage} />
                    <Text style={styles.editLabel}>{t('foodAnalysis.carbs') as string} (г)</Text>
                  </View>
                  <TextInput
                    style={styles.editInput}
                    value={editedCarbs}
                    onChangeText={setEditedCarbs}
                    placeholder={t('foodAnalysis.carbs') as string}
                    keyboardType="numeric"
                  />
                </View>

                <TouchableOpacity
                  style={styles.saveEditButton}
                  onPress={handleSaveEdit}
                  disabled={isAnalyzing}
                >
                  <Pencil size={20} color="#FFFFFF" strokeWidth={2} style={styles.saveButtonIcon} />
                  <Text style={styles.saveEditButtonText}>
                    {isAnalyzing
                      ? (t('foodAnalysis.analyzing') as string)
                      : (t('foodAnalysis.save') as string)}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );


  const buttonIsActive = isSaved || isSaving || existingEntry;
  const buttonColor = buttonIsActive ? '#F97316' : '#111214';

  // Исправление для Android: рендерим контент только после инициализации insets
  // Это предотвращает растягивание экрана на полную высоту при первом запуске
  if (Platform.OS === 'android' && !isInsetsReady) {
    return (
      <LinearGradient
        colors={['#FFFFFF', '#FAFAFA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.containerGradient}
      >
        <View style={styles.container}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            {/* Пустой экран пока insets не готовы */}
          </View>
        </View>
      </LinearGradient>
    );
  }

  const bottomInset = Platform.OS === 'android' ? Math.max(insets.bottom, 24) : insets.bottom;
  const footerPaddingBottom = 0 + bottomInset;
  const modalContentPaddingBottom = 0;
  const modalScrollPaddingBottom = 40 + bottomInset;

  return (
    <LinearGradient
      colors={['#FFFFFF', '#FAFAFA']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.containerGradient}
    >
      <View style={styles.container}>
        {isCheckingExisting ? (
          <View style={styles.loadingBanner}>
            <Text style={styles.loadingBannerText}>{t('foodAnalysis.checkingExisting') as string}</Text>
          </View>
        ) : existingEntry && (
          <View style={styles.existingBanner}>
            <Text style={styles.existingBannerTitle}>{t('foodAnalysis.existingBannerTitle') as string}</Text>
            <Text style={styles.existingBannerSubtitle}>
              {t('foodAnalysis.existingBannerSubtitle') as string}
            </Text>
          </View>
        )}

        {/* Кнопка назад для ручного ввода (без изображения) */}
        {!imageUri && (
          <View style={styles.headerWithBack}>
            <TouchableOpacity
              style={styles.backButtonManual}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backButtonTextManual}>←</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('foodAnalysis.resultsTitle') as string}</Text>
            <View style={{ width: 40 }} />
          </View>
        )}

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {renderImageHeader()}

        <View style={[styles.content, !imageUri && styles.contentWithoutImage]}>
          {renderMacronutrients()}
          {renderDetailedNutrition()}

          <View style={styles.bottomSpacer} />
        </View>
      </ScrollView>

      {renderEditModal()}

      <View style={[styles.footer, { paddingBottom: footerPaddingBottom }]}>
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: buttonColor }]}
            onPress={handleSaveMeal}
            activeOpacity={0.8}
            disabled={isSaving || isCheckingExisting}
          >
            {buttonIsActive ? (
              <Check size={20} color="#FFFFFF" strokeWidth={2.5} style={styles.buttonIcon} />
            ) : (
              <Plus size={20} color="#FFFFFF" strokeWidth={2.5} style={styles.buttonIcon} />
            )}
            <Text style={styles.saveButtonText}>
              {isCheckingExisting
                ? (t('foodAnalysis.checking') as string)
                : isSaving
                  ? (t('foodAnalysis.saving') as string)
                  : existingEntry
                    ? (t('foodAnalysis.updateEntry') as string)
                    : (t('foodAnalysis.addToDiary') as string)}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  containerGradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  headerWithBack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backButtonManual: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonTextManual: {
    fontSize: 20,
    color: COLORS.text,
    fontWeight: '600',
    ...Platform.select({
      android: {
        lineHeight: 20,
        textAlignVertical: 'center',
        includeFontPadding: false,
        marginTop: -2,
      },
    }),
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  scrollView: {
    flex: 1,
  },
  contentWithoutImage: {
    marginTop: 0,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    paddingTop: 24,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 320,
    overflow: 'hidden',
  },
  imageWrapper: {
    width: '100%',
    height: 320,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  shareImageContainer: {
    position: 'absolute',
    overflow: 'hidden',
  },
  foodImage: {
    width: '100%',
    height: '100%',
  },
  shareFoodImage: {
    width: '100%',
    height: '100%',
  },
  shareTextOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 32,
    paddingBottom: 32,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  shareAppHeader: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareAppName: {
    fontSize: 12,
    fontWeight: '300',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    letterSpacing: 0.3,
  },
  shareTopCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 0,
  },
  shareCaloriesRow: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 0,
    marginBottom: 3,
  },
  shareCaloriesValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
    letterSpacing: -0.5,
    paddingHorizontal: 4, // Дополнительный padding для теней
    paddingVertical: 2, // Дополнительный padding для теней
  },
  shareCaloriesLabel: {
    fontSize: 16,
    fontWeight: '300',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
    letterSpacing: 0.2,
    paddingHorizontal: 2, // Дополнительный padding для теней
  },
  shareMacrosRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 12, // Увеличенный отступ для теней
  },
  shareMacroItem: {
    alignItems: 'center',
    minWidth: 60,
    paddingHorizontal: 8, // Увеличенный отступ для теней
    paddingVertical: 4, // Вертикальный отступ для теней
  },
  shareMacroValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    letterSpacing: -0.3,
    paddingHorizontal: 4, // Дополнительный padding для теней
    paddingVertical: 2, // Дополнительный padding для теней
  },
  shareMacroLabel: {
    fontSize: 11,
    fontWeight: '300',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
    marginTop: 3,
    letterSpacing: 0.1,
    paddingHorizontal: 2, // Дополнительный padding для теней
  },
  shareButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 100,
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 10,
  },
  shareButtonBlur: {
    borderRadius: 25,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.49)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  shareButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    
  },
  shareButtonIconContainer: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareButtonIcon: {
    width: 20,
    height: 20,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.21)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 100,
  },
  backButtonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  mainInfoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  foodNameSection: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  foodNameText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 24,
    marginBottom: 8,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#FFF5F0',
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F97316',
    marginLeft: 6,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    marginBottom: 8,
    fontWeight: '500',
  },
  statValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statIcon: {
    fontSize: 18,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111214', // Черный цвет для граммовки
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E5E7EB',
  },
  toggleContainerNew: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  toggleButtonNew: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  toggleButtonActiveNew: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  toggleTextNew: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  toggleTextActiveNew: {
    color: COLORS.text,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    backgroundColor: '#FAFAFA',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  macroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  macroItem: {
    flex: 1,
    alignItems: 'center',
  },
  macroIconImage: {
    width: 24,
    height: 24,
    marginBottom: 6,
    resizeMode: 'contain',
  },
  macroLabelCompact: {
    fontSize: 12,
    color: COLORS.textLight,
    marginBottom: 4,
    fontWeight: '500',
  },
  macroValueCompact: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111214', // Черный цвет для граммовки
  },
  macroDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  detailItemCompact: {
    flex: 1,
    alignItems: 'center',
  },
  detailDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 6,
  },
  detailLabelCompact: {
    fontSize: 11,
    color: COLORS.textLight,
    marginBottom: 4,
    fontWeight: '500',
  },
  detailValueCompact: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111214', // Черный цвет для граммовки
  },
  bottomSpacer: {
    height: 100,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  saveButton: {
    borderRadius: 16,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonIcon: {
    marginRight: 8,
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  existingBanner: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: -8,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  existingBannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  existingBannerSubtitle: {
    fontSize: 13,
    color: COLORS.textLight,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalClose: {
    fontSize: 24,
    color: COLORS.textLight,
    fontWeight: '300',
  },
  modalScroll: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  editField: {
    marginBottom: 20,
  },
  editLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  editLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  editInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: '#FFFFFF',
  },
  editTextarea: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: '#FFFFFF',
    minHeight: 80,
    maxHeight: 120,
  },
  editIconImage: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  saveEditButton: {
    backgroundColor: '#111214',
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  saveButtonIcon: {
    marginRight: 8,
  },
  saveEditButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadingBanner: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    marginHorizontal: 20,
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingBannerText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  skeletonContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
});

export default FoodAnalysisScreen;


