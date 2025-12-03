import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus, Check, Edit2, Scale, Flame, Pencil } from 'lucide-react-native';
import { COLORS } from '../constants/colors';
import { FoodAnalysis, MealType, NutritionEntry, NutritionLogInput, apiService } from '../services/api';
import { getMealTypeByTime, isValidMealType } from '../utils/mealType';
import { useNutrition } from '../context/NutritionContext';
import { useOnboarding } from '../context/OnboardingContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { useLanguage } from '../context/LanguageContext';

interface FoodAnalysisScreenProps {
  navigation: any;
  route: {
    params: {
      analysisData: { foodAnalysis: FoodAnalysis };
      imageUri: string | null;
      mealType?: string;
      date?: string;
    };
  };
}

const FoodAnalysisScreen: React.FC<FoodAnalysisScreenProps> = ({ navigation, route }) => {
  const { analysisData, imageUri, mealType: routeMealType, date } = route.params;
  const { authToken } = useOnboarding();
  const { t } = useLanguage();
  const {
    addNutritionEntry,
    updateNutritionEntry,
    getNutritionByDate,
    findEntry,
  } = useNutrition();
  
  // Проверяем структуру данных - может быть вложенная или прямая структура
  let initialFoodAnalysis: FoodAnalysis;
  
  if ('foodAnalysis' in analysisData) {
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
  
  const [foodAnalysis, setFoodAnalysis] = useState<FoodAnalysis>(initialFoodAnalysis);
  const [viewMode, setViewMode] = useState<'portion' | '100g'>('portion');
  const [isSaving, setIsSaving] = useState(false);
  const [isCheckingExisting, setIsCheckingExisting] = useState(false);
  const [existingEntry, setExistingEntry] = useState<NutritionEntry | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<MealType>(mealTypeNormalized);
  const [showMealTypeSelector, setShowMealTypeSelector] = useState(false);
  
  // Состояния для редактирования
  const [editedName, setEditedName] = useState(foodAnalysis.identifiedFood);
  const [editedPortion, setEditedPortion] = useState(foodAnalysis.portionSize || '');
  const [editedCalories, setEditedCalories] = useState(foodAnalysis.nutritionFactsPerPortion?.calories || '');
  const [editedProtein, setEditedProtein] = useState(foodAnalysis.nutritionFactsPerPortion?.protein || '');
  const [editedFat, setEditedFat] = useState(foodAnalysis.nutritionFactsPerPortion?.fat || '');
  const [editedCarbs, setEditedCarbs] = useState(foodAnalysis.nutritionFactsPerPortion?.carbs || '');

  const nutritionData = viewMode === 'portion' 
    ? foodAnalysis.nutritionFactsPerPortion 
    : foodAnalysis.nutritionFactsPer100g;

  const normalizedDate = useMemo(() => {
    if (date) {
      return date;
    }
    return new Date().toISOString().split('T')[0];
  }, [date]);

  const mealTypeNormalized: MealType = useMemo(() => {
    if (isValidMealType(routeMealType)) {
      return routeMealType;
    }
    return getMealTypeByTime();
  }, [routeMealType]);

  useEffect(() => {
    setSelectedMealType(mealTypeNormalized);
  }, [mealTypeNormalized]);

  useEffect(() => {
    let isMounted = true;

    const loadExistingEntry = async () => {
      try {
        setIsCheckingExisting(true);
        await getNutritionByDate(normalizedDate);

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
      const result = await apiService.analyzeFoodText(authToken, text.trim());
      
      setIsAnalyzing(false);

      if (result.success && result.data) {
        const foodData = result.data.data || result.data;
        const newAnalysis = 'foodAnalysis' in foodData ? foodData.foodAnalysis : foodData as FoodAnalysis;
        
        // Если пользователь явно редактировал название, сохраняем его введенное название
        if (preserveName) {
          newAnalysis.identifiedFood = preserveName;
        }
        
        setFoodAnalysis(newAnalysis);
        // Обновляем значения в форме редактирования
        setEditedName(newAnalysis.identifiedFood);
        setEditedPortion(newAnalysis.portionSize || '');
        setEditedCalories(newAnalysis.nutritionFactsPerPortion?.calories || '');
        setEditedProtein(newAnalysis.nutritionFactsPerPortion?.protein || '');
        setEditedFat(newAnalysis.nutritionFactsPerPortion?.fat || '');
        setEditedCarbs(newAnalysis.nutritionFactsPerPortion?.carbs || '');
        // Закрываем модальное окно после успешного анализа
        setIsEditing(false);
      } else {
        Alert.alert(
          t('foodAnalysis.error') as string,
          result.error || (t('foodAnalysis.analysisErrorDesc') as string)
        );
      }
    } catch (error: any) {
      setIsAnalyzing(false);
      Alert.alert(t('foodAnalysis.error') as string, t('foodAnalysis.analysisError') as string);
      console.error('Text analysis error:', error);
    }
  };

  // Функция для сохранения изменений
  const handleSaveEdit = () => {
    const nameChanged = editedName !== foodAnalysis.identifiedFood;
    const portionChanged = editedPortion !== (foodAnalysis.portionSize || '');
    const caloriesChanged = editedCalories !== (foodAnalysis.nutritionFactsPerPortion?.calories || '');
    const proteinChanged = editedProtein !== (foodAnalysis.nutritionFactsPerPortion?.protein || '');
    const fatChanged = editedFat !== (foodAnalysis.nutritionFactsPerPortion?.fat || '');
    const carbsChanged = editedCarbs !== (foodAnalysis.nutritionFactsPerPortion?.carbs || '');

    // Если изменилось только название - отправляем запрос к AI, но сохраняем введенное пользователем название
    if (nameChanged && !portionChanged && !caloriesChanged && !proteinChanged && !fatChanged && !carbsChanged) {
      handleAnalyzeText(editedName, editedName); // Передаем editedName как preserveName
      return;
    }

    // Если изменились другие параметры - просто обновляем локально
    const portionGrams = parseFloat(editedPortion) || parseFloat(foodAnalysis.portionSize || '0') || 100;
    const oldPortionGrams = parseFloat(foodAnalysis.portionSize || '0') || 100;
    const portionRatio = oldPortionGrams > 0 ? portionGrams / oldPortionGrams : 1;

    // Пересчитываем значения на 100г пропорционально
    const calculatePer100g = (value: string, ratio: number) => {
      const num = parseFloat(value) || 0;
      const per100g = oldPortionGrams > 0 ? (num / oldPortionGrams) * 100 : num;
      return String(Math.round(per100g * 100) / 100);
    };

    const updatedAnalysis: FoodAnalysis = {
      ...foodAnalysis,
      identifiedFood: editedName,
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
        calories: calculatePer100g(editedCalories, portionRatio),
        protein: calculatePer100g(editedProtein, portionRatio),
        fat: calculatePer100g(editedFat, portionRatio),
        carbs: calculatePer100g(editedCarbs, portionRatio),
        fiber: foodAnalysis.nutritionFactsPer100g?.fiber || '',
        sugar: foodAnalysis.nutritionFactsPer100g?.sugar || '',
        sodium: foodAnalysis.nutritionFactsPer100g?.sodium || '',
        cholesterol: foodAnalysis.nutritionFactsPer100g?.cholesterol || '',
      },
    };

    setFoodAnalysis(updatedAnalysis);
    // Обновляем значения в форме редактирования
    setEditedName(updatedAnalysis.identifiedFood);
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
    const match = raw.match(/-?\d+(?:\.\d+)?/);
    if (!match) return 0;
    const parsed = parseFloat(match[0]);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const buildNotes = () => {
    const hints = Array.isArray(foodAnalysis.additionalNotes)
      ? foodAnalysis.additionalNotes.filter(Boolean)
      : [];

    const summaryParts = [] as string[];

    if (foodAnalysis.portionSize) {
      summaryParts.push(`${t('foodAnalysis.portion') as string} ${foodAnalysis.portionSize} г`);
    }

    const caloriesText = nutritionData?.calories
      ? `${t('foodAnalysis.calories') as string} ${parseToNumber(nutritionData.calories)} ккал`
      : null;
    if (caloriesText) {
      summaryParts.push(caloriesText);
    }

    const macrosBrief = [
      { label: 'Б', value: nutritionData?.protein },
      { label: 'Ж', value: nutritionData?.fat },
      { label: 'У', value: nutritionData?.carbs },
    ]
      .map((macro) => {
        const parsed = parseToNumber(macro.value);
        return parsed ? `${macro.label} ${parsed}г` : null;
      })
      .filter(Boolean)
      .join(' · ');

    if (macrosBrief) {
      summaryParts.push(macrosBrief);
    }

    const summaryText = summaryParts.join(' • ');

    const notesPayload = [summaryText, ...hints].filter(Boolean);
    if (notesPayload.length === 0) {
      return undefined;
    }

    return notesPayload.join('\n');
  };

  const handleSaveMeal = async () => {
    if (isSaving) {
      return;
    }

    const portionGrams = parseToNumber(foodAnalysis.recognizedServingSize || foodAnalysis.portionSize);
    const portionData = foodAnalysis.nutritionFactsPerPortion || nutritionData;

    const mealTypeToSave = isValidMealType(selectedMealType)
      ? selectedMealType
      : getMealTypeByTime();

    const payload: NutritionLogInput = {
      date: normalizedDate,
      mealType: mealTypeToSave,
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
        // Сразу переходим на экран Nutrition без Alert
        navigation.navigate('Main', {
          screen: 'Nutrition',
          params: { targetDate: normalizedDate },
        });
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

  const renderImageHeader = () => {
    // Если нет изображения (ручной ввод), не показываем заголовок с картинкой
    if (!imageUri) {
      return null;
    }

    return (
      <View style={styles.imageContainer}>
        <Image source={{ uri: imageUri }} style={styles.foodImage} />
        
        {/* Кнопка назад */}
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <View style={styles.backButtonCircle}>
            <Text style={styles.backButtonText}>←</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  const renderMacronutrients = () => (
    <View style={styles.section}>
      {/* Основная информационная карта */}
      <View style={styles.mainInfoCard}>
        <View style={styles.foodNameSection}>
          <Text style={styles.foodNameText}>{foodAnalysis.identifiedFood}</Text>
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => setIsEditing(true)}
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
              <Text style={styles.statValue}>{foodAnalysis.portionSize}г</Text>
            </View>
          </View>
          
          <View style={styles.statDivider} />
          
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>{t('foodAnalysis.calories') as string}</Text>
            <View style={styles.statValueContainer}>
              <Text style={styles.statIcon}>🔥</Text>
              <Text style={styles.statValue}>{nutritionData.calories} ккал</Text>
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
          <Text style={styles.macroValueCompact}>{nutritionData.protein}г</Text>
        </View>
        <View style={styles.macroDivider} />
        <View style={styles.macroItem}>
          <Image source={require('../../assets/avocado.png')} style={styles.macroIconImage} />
          <Text style={styles.macroLabelCompact}>{t('foodAnalysis.fat') as string}</Text>
          <Text style={styles.macroValueCompact}>{nutritionData.fat}г</Text>
        </View>
        <View style={styles.macroDivider} />
        <View style={styles.macroItem}>
          <Image source={require('../../assets/bread.png')} style={styles.macroIconImage} />
          <Text style={styles.macroLabelCompact}>{t('foodAnalysis.carbs') as string}</Text>
          <Text style={styles.macroValueCompact}>{nutritionData.carbs}г</Text>
        </View>
      </View>
    </View>
  );

  const renderDetailedNutrition = () => (
    <View style={styles.section}>
      <View style={styles.detailsRow}>
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.fiber') as string}</Text>
          <Text style={styles.detailValueCompact}>{nutritionData.fiber}г</Text>
        </View>
        
        <View style={styles.detailDivider} />
        
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.sugar') as string}</Text>
          <Text style={styles.detailValueCompact}>{nutritionData.sugar}г</Text>
        </View>
        
        <View style={styles.detailDivider} />
        
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.sodium') as string}</Text>
          <Text style={styles.detailValueCompact}>{nutritionData.sodium}мг</Text>
        </View>
        
        <View style={styles.detailDivider} />
        
        <View style={styles.detailItemCompact}>
          <Text style={styles.detailLabelCompact}>{t('foodAnalysis.cholesterol') as string}</Text>
          <Text style={styles.detailValueCompact}>{nutritionData.cholesterol}мг</Text>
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
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('foodAnalysis.edit') as string}</Text>
            <TouchableOpacity onPress={() => setIsEditing(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll}>
            {isAnalyzing ? (
              <View style={styles.skeletonContainer}>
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
                    <Text style={styles.editLabel}>{t('foodAnalysis.portionSize') as string}</Text>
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
                    <Text style={styles.editLabel}>{t('foodAnalysis.calories') as string}</Text>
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
                >
                  <Pencil size={20} color="#FFFFFF" strokeWidth={2} style={styles.saveButtonIcon} />
                  <Text style={styles.saveEditButtonText}>{t('foodAnalysis.save') as string}</Text>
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

  return (
    <LinearGradient
      colors={['#FFFFFF', '#FAFAFA']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.containerGradient}
    >
      <View style={styles.container}>
        {existingEntry && !isCheckingExisting && (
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

      <View style={styles.footer}>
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
    height: 320,
    position: 'relative',
  },
  foodImage: {
    width: '100%',
    height: '100%',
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
  skeletonContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
});

export default FoodAnalysisScreen;


