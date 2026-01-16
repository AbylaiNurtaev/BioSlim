import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Image, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { useNutrition } from '../context/NutritionContext';
import { useOnboarding } from '../context/OnboardingContext';
import { MealType, NutritionEntry } from '../services/api';
import { SkeletonLoader } from '../components/SkeletonLoader';
import Svg, { Path, Circle } from 'react-native-svg';
import { useLanguage } from '../context/LanguageContext';
import { translateText } from '../utils/translation';
import { useHints } from '../hooks/useHints';
import HintOverlay, { HintConfig } from '../components/HintOverlay';

const getMealConfig = (t: (key: string) => string): Array<{
  type: MealType;
  label: string;
  defaultTime: string;
}> => [
  { type: 'breakfast', label: t('notes.meals.breakfast'), defaultTime: '08:00' },
  { type: 'lunch', label: t('notes.meals.lunch'), defaultTime: '13:00' },
  { type: 'snack', label: t('notes.meals.snack'), defaultTime: '16:00' },
  { type: 'dinner', label: t('notes.meals.dinner'), defaultTime: '19:00' },
];

const getTodayDate = () => {
  // Используем локальные методы вместо toISOString(), чтобы избежать проблем с часовыми поясами
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDate = (date: string) => {
  try {
    const parsed = new Date(`${date}T00:00:00`);
    return parsed.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch (error) {
    return date;
  }
};

const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
  // Рисуем дугу над центром (полукруг «смотрит» вверх)
  const angleInRadians = (angleInDegrees * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY - radius * Math.sin(angleInRadians),
  };
};

const describeArc = (x: number, y: number, radius: number, startAngle: number, endAngle: number) => {
  const start = polarToCartesian(x, y, radius, startAngle);
  const end = polarToCartesian(x, y, radius, endAngle);
  const deltaAngle = Math.abs(endAngle - startAngle);
  const largeArcFlag = deltaAngle <= 180 ? '0' : '1';
  // Всегда рисуем верхнюю (часовую) дугу
  const sweepFlag = '1';
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end.x} ${end.y}`;
};

const GAUGE_RADIUS = 120;
const GAUGE_STROKE = 18;
const GAUGE_WIDTH = GAUGE_RADIUS * 2 + GAUGE_STROKE * 2;
const GAUGE_CENTER_X = GAUGE_WIDTH / 2;
const GAUGE_CENTER_Y = GAUGE_RADIUS + GAUGE_STROKE;
// Дуга идёт слева направо, чтобы заливка начиналась с левой стороны
const GAUGE_PATH = describeArc(GAUGE_CENTER_X, GAUGE_CENTER_Y, GAUGE_RADIUS, 180, 0);
const GAUGE_ARC_LENGTH = Math.PI * GAUGE_RADIUS;
const AnimatedPath = Animated.createAnimatedComponent(Path);

const NutritionScreen = ({ navigation, route }: any) => {
  const initialDate = route?.params?.targetDate || getTodayDate();
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [expandedMealIds, setExpandedMealIds] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false); // Состояние для pull-to-refresh

  const { getNutritionByDate, dailyNutrition, isLoadingDate } = useNutrition();
  const { userProfile } = useOnboarding();
  const { t, language } = useLanguage();
  const MEAL_CONFIG = getMealConfig(t as (key: string) => string);
  const [translatedFoodNames, setTranslatedFoodNames] = useState<Record<string, string>>({});

  const lastProcessedRouteDate = useRef<string | null>(null);

  // Refs для подсказок
  const scrollViewRef = useRef<ScrollView>(null);
  const gaugeRef = useRef<View>(null);
  const mealsRef = useRef<View>(null);
  const datePickerRef = useRef<View>(null);
  
  // Функция для скролла к элементу
  const scrollToElement = useCallback((ref: React.RefObject<View>, offset: number = 100) => {
    if (ref.current && scrollViewRef.current) {
      ref.current.measureLayout(
        scrollViewRef.current as any,
        (x, y) => {
          scrollViewRef.current?.scrollTo({
            y: Math.max(0, y - offset),
            animated: true,
          });
        },
        () => {
          // Fallback если measureLayout не работает
          setTimeout(() => {
            ref.current?.measure((fx, fy, width, height, px, py) => {
              scrollViewRef.current?.scrollTo({
                y: Math.max(0, py - offset),
                animated: true,
              });
            });
          }, 100);
        }
      );
    }
  }, []);

  // Хук для управления подсказками
  const {
    hintsEnabled,
    currentHint,
    currentHintIndex,
    totalHints,
    showHint,
    startHints,
    nextHint,
    skipHints,
    closeHint,
    isHintCompleted,
  } = useHints();

  // Обновляем выбранную дату, если она приходит через параметры навигации
  // и принудительно обновляем данные для этой даты
  useEffect(() => {
    if (route?.params?.targetDate) {
      const newDate = route.params.targetDate;
      setSelectedDate(newDate);
      
      // Принудительно запрашиваем данные для новой даты
      // Но делаем это только один раз для конкретного значения из параметров роута
      if (lastProcessedRouteDate.current !== newDate) {
        getNutritionByDate(newDate, true);
        lastProcessedRouteDate.current = newDate;
      }
    }
  }, [route?.params?.targetDate, getNutritionByDate]);

  // Загружаем данные для текущей выбранной даты, если она не была обновлена через роут
  useEffect(() => {
    // Если текущая selectedDate не совпадает с последней обработанной датой из роута,
    // значит она изменилась по другой причине (например, свайп), и ее нужно загрузить (без force)
    if (selectedDate !== lastProcessedRouteDate.current) {
      getNutritionByDate(selectedDate);
    }
  }, [selectedDate, getNutritionByDate]);

  // Функция для обновления данных при pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Принудительно обновляем данные питания для выбранной даты
      await getNutritionByDate(selectedDate, true);
    } catch (error) {
      console.error('Error refreshing nutrition:', error);
    } finally {
      setRefreshing(false);
    }
  }, [selectedDate, getNutritionByDate]);

  const nutritionForDate = dailyNutrition[selectedDate] ?? null;
  const isLoading = isLoadingDate(selectedDate);

  const targets = useMemo(
    () => ({
      calories: userProfile?.dailyCalories ? Number(userProfile.dailyCalories) : 2000,
      protein: userProfile?.dailyProteins ? Number(userProfile.dailyProteins) : 120,
      fats: userProfile?.dailyFats ? Number(userProfile.dailyFats) : 67,
      carbs: userProfile?.dailyCarbs ? Number(userProfile.dailyCarbs) : 250,
    }),
    [userProfile]
  );

  const totals = nutritionForDate?.totals;
  const consumed = {
    calories: totals?.calories ?? 0,
    protein: totals?.protein ?? 0,
    fats: totals?.fat ?? 0,
    carbs: totals?.carbs ?? 0,
  };

  const summaryProgress = targets.calories
    ? Math.min(100, (consumed.calories / targets.calories) * 100)
    : 0;
  const remainingCalories = Math.max(targets.calories - consumed.calories, 0);

  const gaugeProgressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isLoading) {
      // Сбрасываем анимацию в 0 при начале загрузки, чтобы потом она красиво заполнилась
      gaugeProgressAnim.setValue(0);
    } else if (summaryProgress > 0) {
      Animated.timing(gaugeProgressAnim, {
        toValue: summaryProgress,
        duration: 1200,
        useNativeDriver: false,
      }).start();
    } else {
      gaugeProgressAnim.setValue(0);
    }
  }, [summaryProgress, gaugeProgressAnim, isLoading]);

  // Запуск подсказок при первом входе
  useEffect(() => {
    if (!hintsEnabled || !userProfile || showHint) {
      return;
    }

    // Небольшая задержка, чтобы элементы успели отрендериться
    const timer = setTimeout(() => {
      const hints: HintConfig[] = [
        {
          id: 'nutrition_gauge',
          targetRef: gaugeRef,
          title: String(t('hints.nutritionGauge.title')),
          description: String(t('hints.nutritionGauge.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
          onNext: () => {
            setTimeout(() => {
              scrollToElement(mealsRef, 200);
            }, 300);
            nextHint();
          },
        },
        {
          id: 'nutrition_meals',
          targetRef: mealsRef,
          title: String(t('hints.nutritionMeals.title')),
          description: String(t('hints.nutritionMeals.description')),
          placement: 'top' as const,
          offset: { x: 0, y: -10 },
        },
      ].filter((hint) => !isHintCompleted(hint.id));

      if (hints.length > 0) {
        // Скроллим к первому элементу
        if (hints[0].targetRef) {
          setTimeout(() => {
            scrollToElement(hints[0].targetRef!, 100);
          }, 500);
        }
        startHints(hints);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [hintsEnabled, userProfile, showHint, startHints, isHintCompleted, t, scrollToElement, nextHint]);

  const hasSummaryData =
    consumed.calories > 0 ||
    Object.values(nutritionForDate?.meals || {}).some((mealEntries: NutritionEntry[]) => (mealEntries || []).length > 0);

  const renderDailySummary = () => {
    const strokeDashoffset = gaugeProgressAnim.interpolate({
      inputRange: [0, 100],
      outputRange: [GAUGE_ARC_LENGTH, 0],
      extrapolate: 'clamp',
    });

    const pointerProgress = Math.min(summaryProgress, 100) / 100;
    const pointerRadians = Math.PI - pointerProgress * Math.PI;
    const pointerPosition = {
      x: GAUGE_CENTER_X + GAUGE_RADIUS * Math.cos(pointerRadians),
      y: GAUGE_CENTER_Y - GAUGE_RADIUS * Math.sin(pointerRadians),
    };

    const macroSummary = [
            {
              key: 'protein',
              label: t('notes.proteins'),
        color: '#34D399',
              consumed: consumed.protein,
              target: targets.protein,
            },
            {
              key: 'fats',
              label: t('notes.fats'),
        color: '#F97316',
              consumed: consumed.fats,
              target: targets.fats,
            },
            {
              key: 'carbs',
              label: t('notes.carbs'),
        color: '#FACC15',
              consumed: consumed.carbs,
              target: targets.carbs,
            },
    ];

            return (
      <View ref={gaugeRef} style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View>
            <Text style={styles.summaryLabel}>{t('nutrition.summary')}</Text>
            <Text style={styles.summaryDate}>{formatDate(selectedDate)}</Text>
          </View>
          <Text style={styles.summaryEmoji}>🔥</Text>
        </View>

        {isLoading ? (
          <View style={styles.summarySkeleton}>
            <SkeletonLoader width="100%" height={150} borderRadius={20} style={{ marginBottom: 18 }} />
            <SkeletonLoader width="100%" height={12} borderRadius={6} style={{ marginBottom: 18 }} />
            <SkeletonLoader width="100%" height={60} borderRadius={12} />
          </View>
        ) : (
          <>
            <View style={styles.gaugeWrapper}>
              <Svg width={GAUGE_WIDTH} height={GAUGE_RADIUS + GAUGE_STROKE * 1.5}>
                {/* Background track - всегда видна */}
                <Path
                  d={GAUGE_PATH}
                  stroke="rgba(31, 41, 55, 0.08)"
                  strokeWidth={GAUGE_STROKE}
                  strokeLinecap="round"
                  fill="none"
                />
                
                {/* Прогресс - только если есть данные */}
                {hasSummaryData && (
                  <>
                    <AnimatedPath
                      d={GAUGE_PATH}
                      stroke="#F97316"
                      strokeWidth={GAUGE_STROKE}
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={[GAUGE_ARC_LENGTH, GAUGE_ARC_LENGTH]}
                      strokeDashoffset={strokeDashoffset}
                    />
                    <Circle 
                      cx={pointerPosition.x} 
                      cy={pointerPosition.y} 
                      r={GAUGE_STROKE / 2.5} 
                      fill="#F97316" 
                      opacity={0.85}
                    />
                  </>
                )}
              </Svg>
              
              <View style={styles.gaugeCenterContent}>
                {hasSummaryData ? (
                  <>
                    <Text style={styles.gaugeValue}>
                      {Math.round(consumed.calories)}
                    </Text>
                    <Text style={styles.gaugeUnit}>{t('notes.caloriesChart.kcal')}</Text>
                    <Text style={styles.gaugeTargetText}>
                      из {targets.calories} {t('notes.caloriesChart.kcal')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.gaugeEmptyIcon}>🍽️</Text>
                    <Text style={styles.gaugeEmptyText}>{t('nutrition.startDay')}</Text>
                    <Text style={styles.gaugeEmptySubtext}>{t('nutrition.addFirstMeal')}</Text>
                  </>
                )}
              </View>
            </View>

            {hasSummaryData && (
              <View style={styles.remainingContainer}>
                <View style={styles.remainingBadge}>
                  <Text style={styles.remainingLabel}>{t('nutrition.remaining')}</Text>
                  <Text style={styles.remainingValue}>
                    {Math.round(remainingCalories)} {t('notes.caloriesChart.kcal')}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.macroSummaryRow}>
              {macroSummary.map((macro) => {
                const percent = hasSummaryData && macro.target 
                  ? Math.min(100, (macro.consumed / macro.target) * 100) 
                  : 0;
                return (
                  <View key={macro.key} style={styles.macroSummaryItem}>
                    <View style={styles.macroHeader}>
                      <Text style={styles.macroSummaryLabel}>{macro.label}</Text>
                      <Text style={[styles.macroSummaryValue, !hasSummaryData && styles.macroValueEmpty]}>
                        {hasSummaryData ? Math.round(macro.consumed) : 0}/{macro.target}{t('notes.gramsUnit')}
                      </Text>
                    </View>
                    <View style={styles.macroSummaryBar}>
                  <View
                    style={[
                          styles.macroSummaryFill, 
                          { 
                            width: `${percent}%`, 
                            backgroundColor: hasSummaryData ? macro.color : 'rgba(156, 163, 175, 0.2)'
                          }
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
          </>
      )}
    </View>
  );
  };

  const mealIcons: Record<MealType, any> = {
    breakfast: require('../../assets/icons/morning.png'),
    lunch: require('../../assets/icons/lunchtime.png'),
    snack: require('../../assets/icons/perekus.png'),
    dinner: require('../../assets/icons/night.png'),
  };

  // Переводим названия еды при изменении данных питания или языка
  useEffect(() => {
    const translateFoodNames = async () => {
      if (language === 'en') return; // Не переводим, если язык английский
      
      const allEntries: NutritionEntry[] = [];
      MEAL_CONFIG.forEach(config => {
        const entries = nutritionForDate?.meals?.[config.type] || [];
        allEntries.push(...entries);
      });

      const newTranslations: Record<string, string> = {};
      
      for (const item of allEntries) {
        if (!item.mealName) continue;
        const mealId = item._id || `${item.mealName}_${item.calories}`;
        const foodNameKey = `${mealId}_${item.mealName}`;
        
        // Переводим только если еще не переведено
        if (!translatedFoodNames[foodNameKey]) {
          const translated = await translateText(item.mealName, language);
          newTranslations[foodNameKey] = translated;
        }
      }
      
      if (Object.keys(newTranslations).length > 0) {
        setTranslatedFoodNames(prev => ({ ...prev, ...newTranslations }));
      }
    };
    
    translateFoodNames();
  }, [nutritionForDate, language, MEAL_CONFIG]);

  const renderMealCard = (config: (typeof MEAL_CONFIG)[number]) => {
    const entries: NutritionEntry[] = nutritionForDate?.meals?.[config.type] || [];
    const mealTotal = entries.reduce(
      (acc, item) => ({
        calories: acc.calories + (item.calories || 0),
        protein: acc.protein + (item.protein || 0),
        fats: acc.fats + (item.fat || 0),
        carbs: acc.carbs + (item.carbs || 0),
      }),
      { calories: 0, protein: 0, fats: 0, carbs: 0 }
    );

    return (
      <TouchableOpacity
        key={config.type}
        activeOpacity={0.9}
        onPress={() =>
          navigation.navigate('ScanFood', {
            mealType: config.type,
            date: selectedDate,
          })
        }
      >
      <View style={styles.card}>
        <View style={styles.mealHeader}>
          <View style={styles.mealTitleRow}>
            <Image
              source={mealIcons[config.type]}
              style={[
                styles.mealIcon,
                config.type === 'lunch' && styles.mealIconLunch,
              ]}
            />
            <View>
              <Text style={styles.mealName}>{config.label}</Text>
              <Text style={styles.mealTime}>{config.defaultTime}</Text>
            </View>
          </View>
          <View style={styles.mealCalories}>
            <Text style={styles.mealCaloriesValue}>{Math.round(mealTotal.calories)}</Text>
            <Text style={styles.mealCaloriesLabel}>{t('notes.caloriesChart.kcal')}</Text>
          </View>
        </View>

        {isLoading ? (
          <View>
            {[1, 2].map((i) => (
              <View key={i} style={styles.foodItem}>
                <View style={styles.foodInfo}>
                  <SkeletonLoader width={180} height={16} style={{ marginBottom: 6 }} />
                  <SkeletonLoader width={250} height={13} style={{ marginBottom: 4 }} />
                  <SkeletonLoader width={150} height={12} />
                </View>
                <SkeletonLoader width={60} height={15} />
              </View>
            ))}
          </View>
        ) : entries.length === 0 ? (
          <Text style={styles.mealPlaceholder}>{t('nutrition.noRecords')}</Text>
        ) : (
          entries.map((item, index) => {
            const mealId = item._id || `${config.type}-${index}`;
            const isExpanded = expandedMealIds.has(mealId);
            const foodNameKey = `${mealId}_${item.mealName}`;
            const displayedName = translatedFoodNames[foodNameKey] || item.mealName;
            
            return (
              <View key={mealId} style={styles.foodItem}>
                <View style={styles.foodInfo}>
                  <TouchableOpacity
                    onPress={() => {
                      const newExpanded = new Set(expandedMealIds);
                      if (isExpanded) {
                        newExpanded.delete(mealId);
                      } else {
                        newExpanded.add(mealId);
                      }
                      setExpandedMealIds(newExpanded);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text 
                      style={styles.foodName} 
                      numberOfLines={isExpanded ? undefined : 1} 
                      ellipsizeMode="tail"
                    >
                      {displayedName}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.foodMacros}>
                    {t('nutrition.portion')}: {Math.round(item.grams ?? 0)} г • 🥩 {Math.round(item.protein ?? 0)}г • 🥑 {Math.round(item.fat ?? 0)}г • 🍞 {Math.round(item.carbs ?? 0)}г
                  </Text>
                  {/* {item.notes ? (
                    <Text style={styles.foodNotes}>{item.notes}</Text>
                  ) : null} */}
                </View>
              </View>
            );
          })
        )}

      </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        ref={scrollViewRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {renderDailySummary()}

        {/* Блок с подбором рецептов по продуктам */}
        <View style={styles.recipesSection}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() =>
              navigation.navigate('RecipesFromImage', {
                defaultMealType: 'dinner',
              })
            }
          >
            <View style={styles.card}>
              <View style={styles.recipesHeaderRow}>
                <View style={styles.recipesTitleContainer}>
                  <Text style={styles.recipesEmoji}>🥗</Text>
                  <View style={styles.recipesTextContainer}>
                    <Text style={styles.recipesTitle}>{t('nutrition.recipesFromProducts')}</Text>
                    <Text style={styles.recipesSubtitle}>
                      {t('nutrition.recipesSubtitle')}
                    </Text>
                  </View>
                </View>
                <View style={styles.recipesPlusButton}>
                  <Text style={styles.recipesPlusText}>+</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        <View ref={mealsRef} style={styles.mealsSection}>
          <Text style={styles.sectionTitle}>{t('nutrition.meals')}</Text>
          {MEAL_CONFIG.map(renderMealCard)}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Подсказки */}
      <HintOverlay
        visible={showHint}
        hint={currentHint}
        onClose={closeHint}
        onNext={nextHint}
        onSkip={skipHints}
        totalHints={totalHints}
        currentHintIndex={currentHintIndex}
      />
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
  summaryCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111214',
  },
  summaryDate: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textLight,
    textTransform: 'capitalize',
  },
  summaryEmoji: {
    fontSize: 28,
  },
  summarySkeleton: {
    width: '100%',
    alignItems: 'center',
  },
  gaugeWrapper: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 20,
    position: 'relative',
  },
  gaugeCenterContent: {
    position: 'absolute',
    top: '42%',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  gaugeValue: {
    fontSize: 44,
    fontWeight: '800',
    color: '#111214',
    lineHeight: 50,
  },
  gaugeUnit: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textLight,
    marginTop: -4,
    marginBottom: 2,
  },
  gaugeValueMuted: {
    color: COLORS.textLight,
  },
  gaugeTargetText: {
    fontSize: 13,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  gaugeEmptyIcon: {
    fontSize: 42,
    marginBottom: 8,
  },
  gaugeEmptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111214',
    marginBottom: 4,
  },
  gaugeEmptySubtext: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textLight,
  },
  remainingContainer: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  remainingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(249, 115, 22, 0.08)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  remainingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  remainingValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F97316',
  },
  macroSummaryRow: {
    flexDirection: 'row',
    gap: 14,
  },
  macroSummaryItem: {
    flex: 1,
    backgroundColor: 'rgba(249, 250, 251, 0.6)',
    borderRadius: 14,
    padding: 12,
  },
  macroHeader: {
    marginBottom: 8,
  },
  macroSummaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111214',
    marginBottom: 4,
  },
  macroSummaryBar: {
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  macroSummaryFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  macroSummaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  macroValueEmpty: {
    color: '#9CA3AF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  mealsSection: {
    marginTop: 8,
  },
  recipesSection: {
    marginTop: 8,
    marginBottom: 4,
  },
  recipesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  recipesTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  recipesTextContainer: {
    flex: 1,
  },
  recipesEmoji: {
    fontSize: 32,
  },
  recipesTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  recipesSubtitle: {
    fontSize: 13,
    color: COLORS.textLight,
  },
  recipesPlusButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  recipesPlusText: {
    fontSize: 24,
    color: '#EB6C3E',
    fontWeight: '300',
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginHorizontal: 24,
    marginBottom: 16,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  mealTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mealIcon: {
    width: 32,
    height: 32,
    marginRight: 12,
    resizeMode: 'contain',
  },
  mealIconLunch: {
    width: 40,
    height: 40,
  },
  mealName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  mealTime: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  mealCalories: {
    alignItems: 'flex-end',
  },
  mealCaloriesValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  mealCaloriesLabel: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  mealLoader: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  mealPlaceholder: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  foodItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  foodMacros: {
    fontSize: 13,
    color: COLORS.textLight,
    flexWrap: 'wrap',
  },
  foodNotes: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.textLight,
    lineHeight: 16,
  },
  foodCalories: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  addFoodButton: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  addFoodText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  bottomSpacer: {
    height: 100,
  },
});

export default NutritionScreen;

