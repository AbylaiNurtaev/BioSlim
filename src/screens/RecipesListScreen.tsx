import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Animated,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';
import { translateRecipes, translateRecipe } from '../utils/translation';

interface Recipe {
  title: string;
  description?: string;
  goalFit?: string;
  ingredients?: Array<{ name: string; amountGrams: number | null }>;
  instructions?: string[];
  nutritionPerPortion?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  nutritionPer100g?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

interface RecipesListScreenProps {
  navigation: any;
  route: {
    params?: {
      recipes?: Recipe[];
      detectedIngredients?: Array<{
        name: string;
        confidence?: number;
        estimatedAmountGrams?: number;
      }>;
    };
  };
}

const RecipesListScreen: React.FC<RecipesListScreenProps> = ({ navigation, route }) => {
  const { t, language } = useLanguage();
  const { recipes: initialRecipes = [], detectedIngredients = [] } = route?.params || {};
  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const loadingAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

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
  }, [isLoading, loadingAnim, pulseAnim]);

  const openRecipeDetail = async (recipe: Recipe) => {
    console.log('Opening recipe detail:', recipe);
    // Переводим рецепт перед открытием деталей (если еще не переведен)
    const translated = await translateRecipe(recipe, language);
    setSelectedRecipe(translated);
    setModalVisible(true);
    // Устанавливаем начальное значение и сразу запускаем анимацию
    fadeAnim.setValue(0);
    requestAnimationFrame(() => {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  const closeRecipeDetail = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
      setSelectedRecipe(null);
    });
  };



  const renderRecipeCard = (recipe: Recipe, index: number) => {
    const nutrition = recipe.nutritionPerPortion || recipe.nutritionPer100g;
    
    return (
      <View key={index} style={styles.recipeCardWrapper}>
        <TouchableOpacity
          style={styles.recipeCard}
          onPress={() => openRecipeDetail(recipe)}
          activeOpacity={0.95}
        >
          <View style={styles.recipeCardContent}>
            <View style={styles.recipeHeader}>
              <Text style={styles.recipeTitle} numberOfLines={2}>
                {recipe.title}
              </Text>
              <View style={styles.arrowButton}>
                <Text style={styles.arrowIcon}>›</Text>
              </View>
            </View>

            {recipe.description && (
              <Text style={styles.recipeDescription} numberOfLines={2}>
                {recipe.description}
              </Text>
            )}

            {nutrition && (
              <View style={styles.nutritionRow}>
                <View style={styles.caloriesRow}>
                  <Text style={styles.caloriesValue}>{Math.round(nutrition.calories)}</Text>
                  <Text style={styles.caloriesLabel}> ккал</Text>
                </View>
                <View style={styles.macrosRow}>
                  <View style={styles.macroItem}>
                    <Image source={require('../../assets/meat.png')} style={styles.macroIcon} />
                    <Text style={styles.macroValue}>{Math.round(nutrition.protein)}</Text>
                  </View>
                  <View style={styles.macroItem}>
                    <Image source={require('../../assets/avocado.png')} style={styles.macroIcon} />
                    <Text style={styles.macroValue}>{Math.round(nutrition.fat)}</Text>
                  </View>
                  <View style={styles.macroItem}>
                    <Image source={require('../../assets/bread.png')} style={styles.macroIcon} />
                    <Text style={styles.macroValue}>{Math.round(nutrition.carbs)}</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  const renderRecipeDetail = () => {
    if (!selectedRecipe || !modalVisible) {
      return null;
    }

    console.log('Rendering recipe detail:', selectedRecipe);
    console.log('Has title:', !!selectedRecipe.title);
    console.log('Has description:', !!selectedRecipe.description);
    console.log('Has ingredients:', !!selectedRecipe.ingredients, selectedRecipe.ingredients?.length);
    console.log('Has instructions:', !!selectedRecipe.instructions, selectedRecipe.instructions?.length);
    const nutrition = selectedRecipe.nutritionPerPortion || selectedRecipe.nutritionPer100g;
    console.log('Has nutrition:', !!nutrition);

    return (
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeRecipeDetail}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalOverlayTouchable}
            activeOpacity={1}
            onPress={closeRecipeDetail}
          />
          <View style={styles.modalContent}>
            <ScrollView
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedRecipe.title}</Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={closeRecipeDetail}
                  activeOpacity={0.7}
                >
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>

              {selectedRecipe.description && (
                <Text style={styles.modalDescription}>{selectedRecipe.description}</Text>
              )}

              {selectedRecipe.goalFit && (
                <View style={styles.goalFitContainer}>
                  <Text style={styles.goalFitIcon}>💡</Text>
                  <Text style={styles.goalFitText}>{selectedRecipe.goalFit}</Text>
                </View>
              )}

              {nutrition && (
                <View style={styles.nutritionSection}>
                  <Text style={styles.sectionTitle}>{t('recipesList.nutrition')}</Text>
                  <View style={styles.nutritionGrid}>
                    <View style={styles.nutritionItem}>
                      <View style={styles.nutritionItemHeader}>
                        <Text style={styles.nutritionEmoji}>🔥</Text>
                        <Text style={styles.nutritionValue}>{Math.round(nutrition.calories)}</Text>
                      </View>
                      <Text style={styles.nutritionItemLabel}>{t('notes.caloriesChart.kcal')}</Text>
                    </View>
                    <View style={styles.nutritionItem}>
                      <View style={styles.nutritionItemHeader}>
                        <Image source={require('../../assets/meat.png')} style={styles.nutritionIcon} />
                        <Text style={styles.nutritionValue}>{Math.round(nutrition.protein)}</Text>
                      </View>
                      <Text style={styles.nutritionItemLabel}>{t('notes.proteins')} {t('notes.gramsUnit')}</Text>
                    </View>
                    <View style={styles.nutritionItem}>
                      <View style={styles.nutritionItemHeader}>
                        <Image source={require('../../assets/avocado.png')} style={styles.nutritionIcon} />
                        <Text style={styles.nutritionValue}>{Math.round(nutrition.fat)}</Text>
                      </View>
                      <Text style={styles.nutritionItemLabel}>{t('notes.fats')} {t('notes.gramsUnit')}</Text>
                    </View>
                    <View style={styles.nutritionItem}>
                      <View style={styles.nutritionItemHeader}>
                        <Image source={require('../../assets/bread.png')} style={styles.nutritionIcon} />
                        <Text style={styles.nutritionValue}>{Math.round(nutrition.carbs)}</Text>
                      </View>
                      <Text style={styles.nutritionItemLabel}>{t('notes.carbs')} {t('notes.gramsUnit')}</Text>
                    </View>
                  </View>
                </View>
              )}

              {selectedRecipe.ingredients && selectedRecipe.ingredients.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{t('recipesList.ingredients')}</Text>
                  <View style={styles.ingredientsList}>
                    {selectedRecipe.ingredients.map((ing, index) => (
                      <View key={index} style={styles.ingredientRow}>
                        <Text style={styles.ingredientName}>• {ing.name}</Text>
                        {ing.amountGrams && (
                          <Text style={styles.ingredientAmount}>{ing.amountGrams} г</Text>
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {selectedRecipe.instructions && selectedRecipe.instructions.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{t('recipesList.instructions')}</Text>
                  <View style={styles.instructionsList}>
                    {selectedRecipe.instructions.map((step, index) => (
                      <View key={index} style={styles.instructionStep}>
                        <View style={styles.stepNumber}>
                          <Text style={styles.stepNumberText}>{index + 1}</Text>
                        </View>
                        <Text style={styles.instructionText}>{step}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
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
          <Text style={styles.loadingText}>{t('recipesList.loading')}</Text>
          <Text style={styles.loadingSubtext}>{t('recipesList.loadingSubtext')}</Text>
        </BlurView>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topHeader}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('recipesList.title')}</Text>
          <Text style={styles.headerSubtitle}>
            {t('recipesList.found')
              .replace('{count}', recipes.length.toString())
              .replace('{plural}', recipes.length === 1 ? t('recipesList.recipe') : recipes.length < 5 ? t('recipesList.recipes2') : t('recipesList.recipes5'))}
          </Text>
        </View>
      </View>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {detectedIngredients && detectedIngredients.length > 0 && (
          <View style={styles.ingredientsCard}>
            <Text style={styles.ingredientsTitle}>{t('recipesList.detectedIngredients')}</Text>
            <View style={styles.ingredientsChips}>
              {detectedIngredients.map((ing, index) => (
                <View key={index} style={styles.ingredientChip}>
                  <Text style={styles.ingredientChipText}>{ing.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {recipes.length > 0 ? (
          <View style={styles.recipesList}>
            {recipes.map((recipe, index) => renderRecipeCard(recipe, index))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateEmoji}>🔍</Text>
            <Text style={styles.emptyStateTitle}>{t('recipesList.notFound')}</Text>
            <Text style={styles.emptyStateText}>
              {t('recipesList.notFoundDesc')}
            </Text>
            <TouchableOpacity
              style={styles.emptyStateButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
            >
              <Text style={styles.emptyStateButtonText}>{t('recipesList.back')}</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {renderRecipeDetail()}
      {renderLoadingAnimation()}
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  header: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: COLORS.textLight,
  },
  ingredientsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  ingredientsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  ingredientsChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ingredientChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  ingredientChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text,
  },
  recipesList: {
    gap: 0,
  },
  recipeCardWrapper: {
    marginBottom: 16,
  },
  recipeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  recipeCardContent: {
    padding: 20,
  },
  recipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 12,
  },
  recipeTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 24,
  },
  arrowButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  arrowIcon: {
    fontSize: 28,
    fontWeight: '300',
    color: '#F97316',
    lineHeight: 32,
  },
  recipeDescription: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: 12,
    lineHeight: 20,
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  caloriesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  caloriesValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F97316',
  },
  caloriesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  macroIcon: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  loadingBlurContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: '#FFFFFF',
    marginBottom: 6,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  modalOverlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '95%',
    width: '100%',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
  },
  modalScrollView: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginRight: 12,
    lineHeight: 30,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  modalDescription: {
    fontSize: 15,
    color: COLORS.textLight,
    lineHeight: 22,
    marginBottom: 16,
  },
  goalFitContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(249, 115, 22, 0.08)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  goalFitIcon: {
    fontSize: 20,
    marginTop: 2,
  },
  goalFitText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#F97316',
    lineHeight: 20,
  },
  nutritionSection: {
    marginBottom: 24,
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
  nutritionGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  nutritionItem: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    minHeight: 100,
    justifyContent: 'center',
  },
  nutritionItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  nutritionIcon: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  nutritionEmoji: {
    fontSize: 20,
  },
  nutritionValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  nutritionItemLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLight,
    textAlign: 'center',
  },
  ingredientsList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  ingredientName: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  ingredientAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  instructionsList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  instructionStep: {
    flexDirection: 'row',
    gap: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  instructionText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 22,
    paddingTop: 6,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyStateEmoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 15,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  emptyStateButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 20,
  },
  emptyStateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default RecipesListScreen;

