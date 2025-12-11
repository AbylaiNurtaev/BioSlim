import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  TextInput,
  Animated,
  Modal,
} from 'react-native';
import { Plus, Check } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService, MealType } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

type GoalType = 'fat_loss' | 'muscle_gain' | 'maintenance';
type DietType = 'omnivore' | 'vegetarian' | 'vegan' | 'keto' | 'pescatarian';

interface RecipesFromImageScreenProps {
  navigation: any;
  route: {
    params?: {
      defaultMealType?: MealType;
    };
  };
}

const getGoalOptions = (t: (key: string) => string): { key: GoalType; label: string; emoji: string }[] => [
  { key: 'fat_loss', label: t('recipes.goals.fatLoss'), emoji: '🔥' },
  { key: 'muscle_gain', label: t('recipes.goals.muscleGain'), emoji: '💪' },
  { key: 'maintenance', label: t('recipes.goals.maintenance'), emoji: '⚖️' },
];

const getDietOptions = (t: (key: string) => string): { key: DietType; label: string }[] => [
  { key: 'omnivore', label: t('recipes.diets.omnivore') },
  { key: 'vegetarian', label: t('recipes.diets.vegetarian') },
  { key: 'vegan', label: t('recipes.diets.vegan') },
  { key: 'keto', label: t('recipes.diets.keto') },
  { key: 'pescatarian', label: t('recipes.diets.pescatarian') },
];

const getMealTypeLabels = (t: (key: string) => string): Record<MealType, string> => ({
  breakfast: t('notes.meals.breakfast'),
  lunch: t('notes.meals.lunch'),
  snack: t('notes.meals.snack'),
  dinner: t('notes.meals.dinner'),
});

const RecipesFromImageScreen: React.FC<RecipesFromImageScreenProps> = ({ navigation, route }) => {
  const { authToken, userProfile } = useOnboarding();
  const { t, language } = useLanguage();
  const goalOptions = getGoalOptions(t);
  const dietOptions = getDietOptions(t);
  const mealTypeLabels = getMealTypeLabels(t);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [goal, setGoal] = useState<GoalType>('fat_loss');
  const [dietType, setDietType] = useState<DietType>('omnivore');
  const [mealType, setMealType] = useState<MealType>(route?.params?.defaultMealType || 'dinner');
  const [manualNotes, setManualNotes] = useState('');
  const [hasMeat, setHasMeat] = useState(false);
  const [hasPotato, setHasPotato] = useState(false);
  const [hasOnion, setHasOnion] = useState(false);
  const [hasFlour, setHasFlour] = useState(false);
  const [hasCarrot, setHasCarrot] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualText, setManualText] = useState('');
  const [recipes, setRecipes] = useState<any[] | null>(null);
  const [detectedIngredients, setDetectedIngredients] = useState<any[] | null>(null);
  const loadingAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const handlePickImage = async (fromCamera: boolean) => {
    try {
      const permissionResult = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(t('recipes.errors.permission'), t('recipes.errors.permissionDesc'));
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.9,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.9,
          });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
        setRecipes(null);
        setDetectedIngredients(null);
        setShowManualInput(false);
        setManualText('');
      }
    } catch (error) {
      console.error('Image pick error:', error);
      Alert.alert(t('recipes.errors.imageError'), t('recipes.errors.imageErrorDesc'));
    }
  };

  useEffect(() => {
    if (isLoading) {
      // Анимация загрузки
      Animated.loop(
        Animated.sequence([
          Animated.timing(loadingAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(loadingAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Пульсация
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      loadingAnim.stopAnimation();
      pulseAnim.stopAnimation();
      loadingAnim.setValue(0);
      pulseAnim.setValue(1);
    }
  }, [isLoading]);

  const handleFindRecipes = async () => {
    if (!authToken) {
      Alert.alert(t('recipes.errors.loginRequired'), t('recipes.errors.loginRequiredDesc'));
      return;
    }

    if (!selectedImage && !manualText.trim()) {
      Alert.alert(t('recipes.errors.addData'), t('recipes.errors.addDataDesc'));
      return;
    }

    setIsLoading(true);

    try {
      let base64Image: string | undefined;
      
      if (selectedImage) {
        const manipResult = await ImageManipulator.manipulateAsync(
          selectedImage,
          [{ resize: { width: 900 } }],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );

        if (!manipResult.base64) {
          throw new Error('Не удалось получить base64 изображения');
        }

        base64Image = `data:image/jpeg;base64,${manipResult.base64}`;
      }

      // Подготовка текста с дополнительными ингредиентами
      let textInput = manualText.trim();
      const additionalIngredients: string[] = [];
      if (hasMeat) additionalIngredients.push('мясо');
      if (hasPotato) additionalIngredients.push('картофель');
      if (hasOnion) additionalIngredients.push('лук');
      if (hasFlour) additionalIngredients.push('мука');
      if (hasCarrot) additionalIngredients.push('морковь');
      
      if (additionalIngredients.length > 0) {
        const ingredientsText = additionalIngredients.join(', ');
        textInput = textInput ? `${textInput}, ${ingredientsText}` : ingredientsText;
      }

      const response = await apiService.getRecipesFromImage(
        authToken,
        base64Image || '',
        {
          goal,
          dietType,
          mealType,
          text: textInput || undefined,
          language: language as 'ru' | 'kz' | 'en',
        }
      );

      if (!response.success || !response.data) {
        Alert.alert(t('recipes.errors.findError'), response.error || t('recipes.errors.findErrorDesc'));
        setIsLoading(false);
        return;
      }

      // Сервер возвращает { success: true, data: { recipes: [...], detectedIngredients: [...] } }
      // response.data уже содержит весь ответ сервера, поэтому нужно обращаться к response.data.data
      // Используем тот же паттерн, что и в FoodAnalysisScreen: result.data.data || result.data
      const recipesData = response.data.data || response.data;
      
      console.log('Recipes response.data:', response.data);
      console.log('Recipes data:', recipesData);
      console.log('Recipes array:', recipesData?.recipes);
      console.log('Detected ingredients:', recipesData?.detectedIngredients);
      
      // Переход на экран со списком рецептов
      navigation.navigate('RecipesList', {
        recipes: recipesData?.recipes || [],
        detectedIngredients: recipesData?.detectedIngredients || [],
      });
    } catch (error: any) {
      console.error('Recipes from image error:', error);
      Alert.alert(t('recipes.errors.findErrorRetry'), error.message || t('recipes.errors.findErrorRetryDesc'));
    } finally {
      setIsLoading(false);
    }
  };

  const renderLoadingAnimation = () => {
    if (!isLoading) return null;

    const rotate = loadingAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });

    const scale = pulseAnim;

    return (
      <Modal visible={isLoading} transparent animationType="fade">
        <BlurView intensity={20} tint="dark" style={styles.loadingBlurContainer}>
          <Animated.View
            style={[
              styles.loadingCircle,
              {
                transform: [{ rotate }, { scale }],
              },
            ]}
          >
            <LinearGradient
              colors={['#F97316', '#EA580C', '#111827']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.loadingGradient}
            >
              <Text style={styles.loadingEmoji}>🥗</Text>
            </LinearGradient>
          </Animated.View>
          <Text style={styles.loadingText}>{t('recipes.loading')}</Text>
          <Text style={styles.loadingSubtext}>{t('recipes.loadingSubtext')}</Text>
        </BlurView>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackButton onPress={() => navigation.goBack()} />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.emojiContainer}>
            <LinearGradient
              colors={['rgba(248, 113, 22, 0.12)', 'rgba(248, 113, 22, 0.04)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emojiGradient}
            >
              <Text style={styles.emoji}>🥗</Text>
            </LinearGradient>
          </View>
          <Text style={styles.title}>{t('recipes.title')}</Text>
          <Text style={styles.subtitle}>
            {t('recipes.subtitle')}
          </Text>
        </View>

        <View style={styles.inputSection}>
          {selectedImage && (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: selectedImage }} style={styles.previewImage} resizeMode="cover" />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => {
                  setSelectedImage(null);
                  setRecipes(null);
                  setDetectedIngredients(null);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.removeImageText}>×</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.inputButtonsRow}>
            <TouchableOpacity
              style={styles.inputButton}
              activeOpacity={0.85}
              onPress={() => handlePickImage(true)}
              disabled={isLoading}
            >
              <LinearGradient
                colors={['#F97316', '#EA580C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.inputButtonGradient}
              >
                <Text style={styles.inputButtonEmoji}>📷</Text>
                <Text style={styles.inputButtonText}>{t('recipes.photo')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.inputButton}
              activeOpacity={0.85}
              onPress={() => handlePickImage(false)}
              disabled={isLoading}
            >
              <LinearGradient
                colors={['#111827', '#1F2937']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.inputButtonGradient}
              >
                <Text style={styles.inputButtonEmoji}>🖼️</Text>
                <Text style={styles.inputButtonText}>{t('recipes.gallery')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.inputButton,
                styles.inputButtonWhite,
                showManualInput && styles.inputButtonActive,
              ]}
              activeOpacity={0.85}
              onPress={() => {
                setShowManualInput(!showManualInput);
                if (!showManualInput) {
                  setSelectedImage(null);
                }
              }}
              disabled={isLoading}
            >
              <View style={[
                styles.inputButtonWhiteContent,
                showManualInput && styles.inputButtonWhiteContentActive,
              ]}>
                <Text style={styles.inputButtonEmoji}>✍️</Text>
                <Text style={[
                  styles.inputButtonTextWhite,
                  showManualInput && styles.inputButtonTextWhiteActive,
                ]}>
                  {t('recipes.manual')}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {showManualInput && (
            <View style={styles.manualTextContainer}>
              <TextInput
                style={styles.manualTextInput}
                placeholder={t('recipes.manualPlaceholder')}
                placeholderTextColor="#9CA3AF"
                value={manualText}
                onChangeText={setManualText}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          )}
        </View>

        <View style={styles.optionsCard}>
          <Text style={styles.optionsTitle}>{t('recipes.forYourGoals')}</Text>

          <View style={styles.optionsRow}>
            <View style={styles.optionColumn}>
              <Text style={styles.optionLabel}>{t('recipes.goal')}</Text>
              <View style={styles.chipRow}>
                {goalOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.chip,
                      goal === opt.key && styles.chipActive,
                    ]}
                    onPress={() => setGoal(opt.key)}
                    activeOpacity={0.8}
                    disabled={isLoading}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        goal === opt.key && styles.chipTextActive,
                      ]}
                    >
                      {opt.emoji} {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.optionsRow}>
            <View style={styles.optionColumn}>
              <Text style={styles.optionLabel}>{t('recipes.dietType')}</Text>
              <View style={styles.chipRowWrap}>
                {dietOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.chipSmall,
                      dietType === opt.key && styles.chipActive,
                    ]}
                    onPress={() => setDietType(opt.key)}
                    activeOpacity={0.8}
                    disabled={isLoading}
                  >
                    <Text
                      style={[
                        styles.chipTextSmall,
                        dietType === opt.key && styles.chipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.optionsRow}>
            <View style={styles.optionColumn}>
              <Text style={styles.optionLabel}>{t('recipes.mealType')}</Text>
              <View style={styles.chipRow}>
                {(Object.keys(mealTypeLabels) as MealType[]).map((mt) => (
                  <TouchableOpacity
                    key={mt}
                    style={[
                      styles.chipSmall,
                      mealType === mt && styles.chipActive,
                    ]}
                    onPress={() => setMealType(mt)}
                    activeOpacity={0.8}
                    disabled={isLoading}
                  >
                    <Text
                      style={[
                        styles.chipTextSmall,
                        mealType === mt && styles.chipTextActive,
                      ]}
                    >
                      {mealTypeLabels[mt]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.manualNotesContainer}>
            <Text style={styles.optionLabel}>{t('recipes.comment')}</Text>
            <TextInput
              style={styles.manualNotesInput}
              placeholder={t('recipes.commentPlaceholder')}
              placeholderTextColor="#9CA3AF"
              value={manualNotes}
              onChangeText={setManualNotes}
              multiline
            />
          </View>

          <View style={styles.additionalIngredientsContainer}>
            <Text style={styles.optionLabel}>{t('recipes.additionalIngredients')}</Text>
            <View style={styles.additionalIngredientsRow}>
              <TouchableOpacity
                style={[
                  styles.addIngredientButton,
                  hasMeat && styles.addIngredientButtonActive,
                ]}
                onPress={() => setHasMeat(!hasMeat)}
                activeOpacity={0.8}
                disabled={isLoading}
              >
                {hasMeat ? (
                  <>
                    <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={[
                      styles.addIngredientButtonText,
                      hasMeat && styles.addIngredientButtonTextActive,
                    ]}>
                      {t('recipes.ingredients.meat')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Plus size={16} color="#6B7280" strokeWidth={2.5} />
                    <Text style={styles.addIngredientButtonText}>{t('recipes.ingredients.meat')}</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.addIngredientButton,
                  hasPotato && styles.addIngredientButtonActive,
                ]}
                onPress={() => setHasPotato(!hasPotato)}
                activeOpacity={0.8}
                disabled={isLoading}
              >
                {hasPotato ? (
                  <>
                    <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={[
                      styles.addIngredientButtonText,
                      hasPotato && styles.addIngredientButtonTextActive,
                    ]}>
                      {t('recipes.ingredients.potato')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Plus size={16} color="#6B7280" strokeWidth={2.5} />
                    <Text style={styles.addIngredientButtonText}>{t('recipes.ingredients.potato')}</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.addIngredientButton,
                  hasOnion && styles.addIngredientButtonActive,
                ]}
                onPress={() => setHasOnion(!hasOnion)}
                activeOpacity={0.8}
                disabled={isLoading}
              >
                {hasOnion ? (
                  <>
                    <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={[
                      styles.addIngredientButtonText,
                      hasOnion && styles.addIngredientButtonTextActive,
                    ]}>
                      {t('recipes.ingredients.onion')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Plus size={16} color="#6B7280" strokeWidth={2.5} />
                    <Text style={styles.addIngredientButtonText}>{t('recipes.ingredients.onion')}</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.addIngredientButton,
                  hasFlour && styles.addIngredientButtonActive,
                ]}
                onPress={() => setHasFlour(!hasFlour)}
                activeOpacity={0.8}
                disabled={isLoading}
              >
                {hasFlour ? (
                  <>
                    <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={[
                      styles.addIngredientButtonText,
                      hasFlour && styles.addIngredientButtonTextActive,
                    ]}>
                      {t('recipes.ingredients.flour')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Plus size={16} color="#6B7280" strokeWidth={2.5} />
                    <Text style={styles.addIngredientButtonText}>{t('recipes.ingredients.flour')}</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.addIngredientButton,
                  hasCarrot && styles.addIngredientButtonActive,
                ]}
                onPress={() => setHasCarrot(!hasCarrot)}
                activeOpacity={0.8}
                disabled={isLoading}
              >
                {hasCarrot ? (
                  <>
                    <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={[
                      styles.addIngredientButtonText,
                      hasCarrot && styles.addIngredientButtonTextActive,
                    ]}>
                      {t('recipes.ingredients.carrot')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Plus size={16} color="#6B7280" strokeWidth={2.5} />
                    <Text style={styles.addIngredientButtonText}>{t('recipes.ingredients.carrot')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, isLoading && styles.primaryButtonDisabled]}
          activeOpacity={0.9}
          onPress={handleFindRecipes}
          disabled={isLoading || (!selectedImage && !manualText.trim())}
        >
          <LinearGradient
            colors={(selectedImage || manualText.trim()) ? ['#F97316', '#EA580C'] : ['#D1D5DB', '#9CA3AF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.primaryButtonGradient}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>{t('recipes.findRecipes')}</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {renderLoadingAnimation()}

        <View style={{ height: 48 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  emojiContainer: {
    marginBottom: 20,
  },
  emojiGradient: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 52,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 22,
  },
  inputSection: {
    marginBottom: 20,
  },
  imagePreviewContainer: {
    position: 'relative',
    marginBottom: 14,
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: 24,
    backgroundColor: '#E5E7EB',
  },
  removeImageButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeImageText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  inputButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'stretch',
  },
  inputButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    minHeight: 48,
    justifyContent: 'center',
  },
  inputButtonWhite: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  inputButtonActive: {
    borderColor: '#F97316',
  },
  inputButtonGradient: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  inputButtonWhiteContent: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  inputButtonWhiteContentActive: {
    backgroundColor: '#F97316',
    borderRadius: 16,
  },
  inputButtonEmoji: {
    fontSize: 16,
  },
  inputButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inputButtonTextWhite: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  inputButtonTextWhiteActive: {
    color: '#FFFFFF',
  },
  manualTextContainer: {
    marginTop: 14,
  },
  manualTextInput: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 100,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: '#F9FAFB',
    textAlignVertical: 'top',
  },
  optionsCard: {
    marginTop: 12,
    marginBottom: 20,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  optionsTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  optionsRow: {
    marginBottom: 10,
  },
  optionColumn: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chipRowWrap: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
  },
  chipSmall: {
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
  },
  chipActive: {
    backgroundColor: '#F97316',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  chipTextSmall: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  manualNotesContainer: {
    marginTop: 10,
  },
  manualNotesInput: {
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 48,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#F9FAFB',
  },
  additionalIngredientsContainer: {
    marginTop: 10,
  },
  additionalIngredientsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  addIngredientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    gap: 6,
  },
  addIngredientButtonActive: {
    backgroundColor: '#F97316',
  },
  addIngredientButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  addIngredientButtonTextActive: {
    color: '#FFFFFF',
  },
  primaryButton: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  primaryButtonDisabled: {
    shadowOpacity: 0.1,
  },
  primaryButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  loadingBlurContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  loadingCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    marginBottom: 24,
  },
  loadingGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingEmoji: {
    fontSize: 56,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  loadingSubtext: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  recipesCard: {
    marginTop: 4,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 18,
  },
  recipesTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  ingredientsContainer: {
    marginBottom: 10,
  },
  ingredientsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 4,
  },
  ingredientsChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  ingredientChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  ingredientChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.text,
  },
  recipeItem: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  recipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  recipeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    marginRight: 8,
  },
  recipeCalories: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F97316',
  },
  recipeDescription: {
    fontSize: 13,
    color: COLORS.textLight,
    marginBottom: 6,
  },
  recipeSection: {
    marginTop: 4,
  },
  recipeSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  recipeBullet: {
    fontSize: 13,
    color: COLORS.textLight,
    marginBottom: 2,
  },
});

export default RecipesFromImageScreen;


