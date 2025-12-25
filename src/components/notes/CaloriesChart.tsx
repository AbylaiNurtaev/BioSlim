import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated, TouchableOpacity, Modal } from 'react-native';
import { DailyCaloriesData } from '../../services/api';
import { COLORS } from '../../constants/colors';
import { SkeletonLoader } from '../SkeletonLoader';
import { useLanguage } from '../../context/LanguageContext';

interface CaloriesChartProps {
  data: DailyCaloriesData[];
  targetCalories: number;
  isFemale: boolean; // true для женщин (розовый), false для мужчин (оранжевый)
  isLoading?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CONTAINER_PADDING = 20;
const CHART_PADDING = 25;
const BAR_WIDTH = 16; // Ширина баров из SVG
const BAR_HEIGHT = 146; // Высота всего бара (включая отступ под номер дня)
const BAR_BORDER_RADIUS = 8; // BorderRadius из SVG
const BAR_SPACING = (SCREEN_WIDTH - CONTAINER_PADDING * 2 - CHART_PADDING * 2 - BAR_WIDTH * 10) / 9; // Отступы между 10 барами
const EMPTY_COLOR = '#E9EDF7'; // Серый цвет для пустых баров
const FILLABLE_BAR_HEIGHT = BAR_HEIGHT - 20; // Учёт отступа под номер дня

const CaloriesChart: React.FC<CaloriesChartProps> = ({
  data,
  targetCalories,
  isFemale,
  isLoading = false,
}) => {
  const { t } = useLanguage();
  // Берем последние 10 дней из данных (включая сегодня)
  const chartData = React.useMemo(() => {
    const dateMap = new Map(data.map((item) => [item.date, item]));
    const days: DailyCaloriesData[] = [];

    // Функция для форматирования даты в локальном времени (YYYY-MM-DD)
    const formatLocalDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Генерируем 10 дней: от 9 дней назад до сегодня (включительно)
    for (let i = 9; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      // Используем локальное время, а не UTC
      const dateKey = formatLocalDate(date);
      days.push(
        dateMap.get(dateKey) ?? {
          date: dateKey,
          totalCalories: 0,
        }
      );
    }

    return days;
  }, [data]);
  
  const highestRecordedCalories = React.useMemo(
    () => chartData.reduce((max, item) => Math.max(max, item.totalCalories || 0), 0),
    [chartData]
  );

  // Максимум для масштабирования берём либо целевой, либо фактический, но не меньше 1
  const scaleMaxCalories = Math.max(highestRecordedCalories, targetCalories || 0, 1);

  // Доля целевых калорий в масштабе (ограничиваем 100%)
  const targetPercentage =
    targetCalories > 0 ? Math.min(targetCalories / scaleMaxCalories, 1) : 0;

  const showTargetLine = targetCalories > 0 && scaleMaxCalories > 0;

  // Цвета в зависимости от пола
  const accentColor = isFemale ? '#EC4899' : '#FF9100'; // Розовый для женщин, оранжевый для мужчин
  const blackColor = '#000000';

  // Определяем цвет для каждого бара (чередование: первый черный, второй акцентный и т.д.)
  const getBarColor = (index: number, calories: number) => {
    if (calories === 0) return EMPTY_COLOR; // Серый для пустых
    return index % 2 === 0 ? blackColor : accentColor;
  };

  // Вычисляем среднее значение калорий за последние 10 дней
  const averageCalories = React.useMemo(() => {
    const validDays = chartData.filter((d) => d.totalCalories > 0);
    if (validDays.length === 0) return 0;
    const sum = validDays.reduce((acc, d) => acc + (d.totalCalories || 0), 0);
    return Math.round(sum / validDays.length);
  }, [chartData]);

  // Состояние для подсказки
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [tooltipData, setTooltipData] = useState<{ calories: number; date: string } | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  // Получаем название месяца
  const getMonthName = () => {
    const monthNames = t('notes.caloriesChart.months') as string[];
    return monthNames[new Date().getMonth()];
  };

  // Получаем число дня из даты
  const getDayNumber = (dateString: string) => {
    const date = new Date(dateString);
    return date.getDate();
  };

  // Обработчик нажатия на разметку
  const handleMarkerPress = (item: DailyCaloriesData, index: number, event: any) => {
    const { pageX, pageY } = event.nativeEvent;
    setTooltipData({ calories: item.totalCalories, date: item.date });
    setTooltipPosition({ x: pageX, y: pageY });
    setTooltipVisible(true);
  };

  // Создаем анимации для каждого бара (всегда 10 баров)
  const barAnimations = useRef(
    Array.from({ length: 10 }, () => new Animated.Value(0))
  ).current;

  // Запускаем анимацию появления баров
  useEffect(() => {
    if (!isLoading && chartData.length > 0) {
      // Сбрасываем все анимации
      barAnimations.forEach((anim) => anim.setValue(0));
      
      // Запускаем анимацию с задержкой для каждого бара
      const animations = barAnimations.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 600,
          delay: index * 50,
          useNativeDriver: false,
        })
      );

      Animated.parallel(animations).start();
    }
  }, [isLoading, chartData]);

  // Вычисляем высоту заполнения бара
  const getBarFillHeight = (calories: number) => {
    if (scaleMaxCalories === 0 || calories === 0) return 0;
    const percentage = Math.min(calories / scaleMaxCalories, 1);
    return percentage * FILLABLE_BAR_HEIGHT;
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.cardBody}>
          <View style={styles.header}>
            <SkeletonLoader width={70} height={14} style={{ marginBottom: 6 }} />
            <SkeletonLoader width={140} height={30} borderRadius={15} />
          </View>
          <View style={styles.chartContainer}>
            <View style={styles.chartGraphic}>
              {Array.from({ length: 10 }).map((_, index) => (
                <View
                  key={`calories-skeleton-${index}`}
                  style={[styles.barGroup, index === 9 && styles.barGroupLast]}
                >
                  <View style={styles.barBackground} />
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: BAR_HEIGHT * 0.6,
                        backgroundColor: '#E5E7EB',
                      },
                    ]}
                  />
                </View>
              ))}
            </View>
          </View>
          <View style={styles.monthContainer}>
            <SkeletonLoader width={90} height={16} />
          </View>
        </View>
      </View>
    );
  }

  if (!chartData || chartData.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.cardBody}>
          <View style={styles.header}>
            <Text style={styles.subtitle}>{t('notes.caloriesChart.average')}</Text>
            <Text style={styles.caloriesValue}>~0 {t('notes.caloriesChart.kcal')}</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.cardBody}>
        {/* Заголовок со средним значением калорий */}
        <View style={styles.header}>
          <Text style={styles.subtitle}>{t('notes.caloriesChart.average')}</Text>
          <Text style={styles.caloriesValue}>
            ~{averageCalories.toLocaleString('ru-RU')} {t('notes.caloriesChart.kcal')}
          </Text>
        </View>

        {/* График с вертикальными барами */}
        <View style={styles.chartContainer}>
          <View style={styles.chartGraphic}>
            {/* Разметка целевых калорий */}
            {showTargetLine && (
              <View
                style={[
                  styles.markerLine,
                  { top: Math.max(0, (1 - targetPercentage) * FILLABLE_BAR_HEIGHT) },
                ]}
              />
            )}
            
            {chartData.map((item, index) => {
              const fillHeight = getBarFillHeight(item.totalCalories);
              const barColor = getBarColor(index, item.totalCalories);
              const dayNumber = getDayNumber(item.date);
              
              // Анимация высоты заполнения
              const animatedHeight = barAnimations[index].interpolate({
                inputRange: [0, 1],
                outputRange: [0, fillHeight],
              });

              return (
                <TouchableOpacity
                  key={`${item.date}-${index}`}
                  style={[
                    styles.barGroup,
                    index === chartData.length - 1 && styles.barGroupLast
                  ]}
                  onPress={(e) => handleMarkerPress(item, index, e)}
                  activeOpacity={0.7}
                >
                  {/* Фон бара - полная высота */}
                  <View style={styles.barBackground} />
                  
                  {/* Заполнение бара с анимацией - растет снизу вверх */}
                  <Animated.View
                    style={[
                      styles.barFill,
                      {
                        height: animatedHeight,
                        backgroundColor: barColor,
                      },
                    ]}
                  />
                  
                  {/* Число дня под баром */}
                  <Text style={styles.dayNumber}>{dayNumber}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Надпись текущего месяца */}
        <View style={styles.monthContainer}>
          <Text style={styles.monthText}>{getMonthName()}</Text>
        </View>
      </View>

      {/* Подсказка с калориями */}
      <Modal
        visible={tooltipVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setTooltipVisible(false)}
      >
        <TouchableOpacity
          style={styles.tooltipOverlay}
          activeOpacity={1}
          onPress={() => setTooltipVisible(false)}
        >
          <View
            style={[
              styles.tooltip,
              {
                left: tooltipPosition.x - 50,
                top: tooltipPosition.y - 60,
              },
            ]}
          >
            <Text style={styles.tooltipText}>
              {tooltipData?.calories || 0} {t('notes.caloriesChart.kcal')}
            </Text>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: CONTAINER_PADDING,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardBody: {
    width: '100%',
    minHeight: 196,
    paddingTop: 25,
    paddingBottom: 25,
  },
  header: {
    alignItems: 'center',
    marginBottom: 25,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: 4,
    fontWeight: '500',
  },
  caloriesValue: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  chartContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  chartGraphic: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: CHART_PADDING,
    height: BAR_HEIGHT + 20, // Добавляем место для чисел дней
  },
  markerLine: {
    position: 'absolute',
    top: 0,
    left: CHART_PADDING,
    right: CHART_PADDING,
    height: 2,
    backgroundColor: '#D1D5DB',
    opacity: 0.5,
  },
  barGroup: {
    width: BAR_WIDTH,
    height: BAR_HEIGHT,
    position: 'relative',
    marginRight: BAR_SPACING,
  },
  barGroupLast: {
    marginRight: 0,
  },
  barBackground: {
    position: 'absolute',
    width: '100%',
    height: BAR_HEIGHT,
    backgroundColor: EMPTY_COLOR,
    borderRadius: BAR_BORDER_RADIUS,
    bottom: 0,
    left: 0,
  },
  barFill: {
    position: 'absolute',
    width: '100%',
    borderRadius: BAR_BORDER_RADIUS,
    bottom: 20, // Оставляем место для числа дня
    left: 0,
    minHeight: 0,
    maxHeight: FILLABLE_BAR_HEIGHT,
  },
  dayNumber: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    fontWeight: '500',
  },
  monthContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  monthText: {
    fontSize: 14,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  tooltipOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: '#111214',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textLight,
    textAlign: 'center',
    paddingVertical: 40,
  },
});

export default CaloriesChart;
