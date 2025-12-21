import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, ScrollView, Image } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { COLORS } from '../../constants/colors';
import { apiService } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { SkeletonLoader } from '../SkeletonLoader';

const screenWidth = Dimensions.get('window').width;

interface WellnessChartsProps {
  authToken: string | null;
  onRefresh?: () => void;
  refreshTrigger?: number; // Изменение этого значения вызовет обновление данных
  waterGoal?: number; // Цель по воде в мл
}

interface WellnessData {
  date: string;
  waterMl: number;
  sleepHours: number;
  stressLevel: number;
}

const WellnessCharts: React.FC<WellnessChartsProps> = ({ authToken, refreshTrigger, waterGoal = 2500 }) => {
  const { t } = useLanguage();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [isLoading, setIsLoading] = useState(true);
  const [allData, setAllData] = useState<WellnessData[]>([]); // Все данные за 30 дней
  const [waterData, setWaterData] = useState<WellnessData[]>([]);
  const [sleepData, setSleepData] = useState<WellnessData[]>([]);
  const [stressData, setStressData] = useState<WellnessData[]>([]);
  const [activeChartIndex, setActiveChartIndex] = useState(0); // Активный график
  const scrollViewRef = useRef<ScrollView>(null);

  // Загружаем данные при монтировании и при изменении refreshTrigger
  useEffect(() => {
    if (authToken) {
      loadWellnessData();
    }
  }, [authToken, refreshTrigger]);

  // При переключении периода фильтруем уже загруженные данные
  useEffect(() => {
    filterDataByPeriod();
  }, [period, allData]);

  const loadWellnessData = async () => {
    if (!authToken) return;

    setIsLoading(true);
    try {
      const today = new Date();
      const startDate = new Date(today);
      
      // Всегда загружаем данные за 30 дней
      startDate.setDate(today.getDate() - 29); // 30 дней включая сегодня

      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = today.toISOString().split('T')[0];

      console.log('📊 Loading wellness data (30 days):', { startDateStr, endDateStr });

      // Получаем данные за месяц (включает воду, сон и стресс)
      const currentMonth = today.toISOString().slice(0, 7); // YYYY-MM
      const result = await apiService.getWellnessMonthSummary(authToken, currentMonth);

      if (result.success && result.data) {
        // Обрабатываем данные - result.data может быть массивом
        const wellnessArray = Array.isArray(result.data) ? result.data : (result.data as any)?.data || [];
        
        console.log('✅ Wellness data loaded:', wellnessArray.length, 'entries');

        // Создаем массив всех дат в диапазоне
        const allDates: string[] = [];
        const currentDate = new Date(startDate);
        while (currentDate <= today) {
          allDates.push(currentDate.toISOString().split('T')[0]);
          currentDate.setDate(currentDate.getDate() + 1);
        }

        // Создаем мапу данных по датам
        const dataMap = new Map<string, WellnessData>();
        wellnessArray.forEach((item: any) => {
          const sleepHours = parseFloat(item.sleepHours || '0');
          let stressValue = 0;
          
          // Преобразуем stressLevel в число (0-10)
          // Может прийти как число или как строка
          if (typeof item.stressLevel === 'number') {
            stressValue = item.stressLevel;
          } else if (typeof item.stressLevel === 'string') {
            const stressLevel = item.stressLevel.toLowerCase();
            if (stressLevel.includes('низк') || stressLevel === 'low' || stressLevel === 'calm' || stressLevel === 'relaxed') stressValue = 2;
            else if (stressLevel.includes('средн') || stressLevel === 'normal' || stressLevel === 'medium') stressValue = 5;
            else if (stressLevel.includes('высок') || stressLevel === 'high' || stressLevel === 'panic' || stressLevel === 'stress') stressValue = 8;
          }

          // Нормализуем дату - убираем время, оставляем только YYYY-MM-DD
          const normalizedDate = item.date.includes('T') ? item.date.split('T')[0] : item.date;
          
          dataMap.set(normalizedDate, {
            date: normalizedDate,
            waterMl: item.waterMl || 0,
            sleepHours: sleepHours,
            stressLevel: stressValue,
          });
        });

        // Заполняем недостающие даты нулями
        const completeData: WellnessData[] = allDates.map(date => 
          dataMap.get(date) || {
            date,
            waterMl: 0,
            sleepHours: 0,
            stressLevel: 0,
          }
        );

        // Сохраняем все данные за 30 дней
        setAllData(completeData);
      } else {
        // Если нет данных, создаем пустые массивы
        setAllData([]);
      }
    } catch (error) {
      console.error('❌ Error loading wellness data:', error);
      setAllData([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Фильтруем данные в зависимости от выбранного периода
  const filterDataByPeriod = () => {
    if (allData.length === 0) {
      setWaterData([]);
      setSleepData([]);
      setStressData([]);
      return;
    }

    let filteredData = allData;
    
    if (period === 'week') {
      // Берем последние 7 дней
      filteredData = allData.slice(-7);
    }
    // Для month берем все данные (уже 30 дней)

    setWaterData(filteredData);
    setSleepData(filteredData);
    setStressData(filteredData);
  };

  // Функция для обновления данных (вызывается после изменения воды/сна/стресса)
  const refreshData = () => {
    loadWellnessData();
  };

  const getLabels = () => {
    if (waterData.length === 0) return [];
    
    if (period === 'week') {
      // Для недели показываем дни недели
      const daysArray = t('notes.calendar.daysFromSunday');
      const days = Array.isArray(daysArray) ? daysArray : ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
      
      return waterData.map(item => {
        const date = new Date(item.date);
        return days[date.getDay()];
      });
    } else {
      // Для месяца показываем каждую 5-ю дату
      return waterData.map((item, index) => {
        if (index % 5 === 0 || index === waterData.length - 1) {
          const date = new Date(item.date);
          return `${date.getDate()}/${date.getMonth() + 1}`;
        }
        return '';
      });
    }
  };

  const chartConfig = {
    backgroundColor: '#FFFFFF',
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(65, 77, 84, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: '#FFFFFF',
    },
    propsForBackgroundLines: {
      strokeDasharray: '', // сплошные линии
      stroke: '#F3F4F6',
      strokeWidth: 1,
    },
  };

  const waterChartConfig = {
    ...chartConfig,
    color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
  };

  const sleepChartConfig = {
    ...chartConfig,
    color: (opacity = 1) => `rgba(156, 39, 176, ${opacity})`,
  };

  const stressChartConfig = {
    ...chartConfig,
    color: (opacity = 1) => `rgba(244, 67, 54, ${opacity})`,
  };

  const hasData = waterData.length > 0 && (
    waterData.some(d => d.waterMl > 0) ||
    sleepData.some(d => d.sleepHours > 0) ||
    stressData.some(d => d.stressLevel > 0)
  );

  // Подсчитываем какие графики отображаются
  const visibleCharts = [
    waterData.some(d => d.waterMl > 0),
    sleepData.some(d => d.sleepHours > 0),
    stressData.some(d => d.stressLevel > 0)
  ];
  const chartCount = visibleCharts.filter(Boolean).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('notes.wellnessStats') || 'Статистика здоровья'}</Text>
        <View style={styles.periodSelector}>
          <TouchableOpacity
            style={[styles.periodButton, period === 'week' && styles.periodButtonActive]}
            onPress={() => setPeriod('week')}
            activeOpacity={0.7}
          >
            <Text style={[styles.periodButtonText, period === 'week' && styles.periodButtonTextActive]}>
              7 {t('notes.days') || 'дн'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.periodButton, period === 'month' && styles.periodButtonActive]}
            onPress={() => setPeriod('month')}
            activeOpacity={0.7}
          >
            <Text style={[styles.periodButtonText, period === 'month' && styles.periodButtonTextActive]}>
              30 {t('notes.days') || 'дн'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isLoading ? (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          snapToInterval={screenWidth}
          decelerationRate="fast"
          style={styles.chartsScroll}
        >
          {/* Скелетон для 3 графиков */}
          {[0, 1, 2].map((index) => (
            <View key={index} style={styles.chartCard}>
              <View style={styles.chartWrapper}>
                <View style={styles.chartHeader}>
                  <View style={styles.chartTitleRow}>
                    <SkeletonLoader width={8} height={8} borderRadius={4} />
                    <View style={{ marginLeft: 8 }}>
                      <SkeletonLoader width={80} height={20} borderRadius={8} />
                    </View>
                  </View>
                  <SkeletonLoader width={70} height={20} borderRadius={8} />
                </View>
                
                {/* Скелетон графика */}
                <View style={styles.skeletonChart}>
                  {/* Горизонтальные линии */}
                  {[0, 1, 2, 3, 4].map((lineIndex) => (
                    <View 
                      key={lineIndex} 
                      style={[
                        styles.skeletonLine,
                        { top: lineIndex * 44 }
                      ]}
                    />
                  ))}
                  
                  {/* Точки данных */}
                  <View style={styles.skeletonDataPoints}>
                    {[0, 1, 2, 3, 4, 5, 6].map((pointIndex) => (
                      <View 
                        key={pointIndex} 
                        style={[
                          styles.skeletonPoint,
                          { 
                            left: pointIndex * ((screenWidth - 48 - 40) / 6),
                            bottom: Math.random() * 150 + 20 
                          }
                        ]}
                      >
                        <SkeletonLoader width={8} height={8} borderRadius={4} />
                      </View>
                    ))}
                  </View>
                  
                  {/* Подписи дней */}
                  <View style={styles.skeletonLabels}>
                    {[0, 1, 2, 3, 4, 5, 6].map((labelIndex) => (
                      <SkeletonLoader 
                        key={labelIndex} 
                        width={20} 
                        height={12} 
                        borderRadius={4} 
                      />
                    ))}
                  </View>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : !hasData ? (
        <View style={styles.emptyContainer}>
          <Image 
            source={require('../../../assets/dont_know.png')} 
            style={styles.emptyImage}
            resizeMode="contain"
          />
          <Text style={styles.emptyTitle}>
            {t('notes.noWellnessData') || 'Нет данных за выбранный период'}
          </Text>
          <Text style={styles.emptyDescription}>
            {t('notes.trackWaterSleepStress') || 'Отслеживайте воду, сон и стресс каждый день, чтобы видеть статистику и получать персональные советы о здоровье'}
          </Text>
        </View>
      ) : (
        <>
        <ScrollView 
          ref={scrollViewRef}
          horizontal 
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          snapToInterval={screenWidth} // Полная ширина экрана
          decelerationRate="fast"
          onScroll={(event) => {
            const scrollPosition = event.nativeEvent.contentOffset.x;
            const index = Math.round(scrollPosition / screenWidth);
            setActiveChartIndex(index);
          }}
          scrollEventThrottle={16}
          style={styles.chartsScroll}
        >
          {/* График воды */}
          {waterData.some(d => d.waterMl > 0) && (
            <View style={styles.chartCard}>
              <View style={styles.chartWrapper}>
                <View style={styles.chartHeader}>
                  <View style={styles.chartTitleRow}>
                    <View style={[styles.chartDot, { backgroundColor: '#2196F3' }]} />
                    <Text style={styles.chartTitle}>{t('notes.water') || 'Вода'}</Text>
                  </View>
                  <Text style={styles.chartAverage}>
                    ≈ {Math.round(waterData.reduce((sum, d) => sum + d.waterMl, 0) / waterData.filter(d => d.waterMl > 0).length || 0)} мл
                  </Text>
                </View>
                <LineChart
                data={{
                  labels: getLabels(),
                  datasets: [
                    {
                      data: waterData.map(d => d.waterMl || 0),
                    },
                    {
                      data: [waterGoal], // Устанавливаем цель как максимум шкалы
                      withDots: false,
                      strokeWidth: 0,
                    }
                  ],
                }}
                width={screenWidth - 48} // Полная ширина минус отступы карточки (24 * 2)
                height={220}
                chartConfig={waterChartConfig}
                bezier
                style={styles.chart}
                withInnerLines={true}
                withOuterLines={false}
                withVerticalLines={false}
                withHorizontalLines={true}
                fromZero={true}
                yAxisSuffix=" мл"
                yAxisInterval={1}
                segments={4}
              />
              </View>
            </View>
          )}

          {/* График сна */}
          {sleepData.some(d => d.sleepHours > 0) && (
            <View style={styles.chartCard}>
              <View style={styles.chartWrapper}>
                <View style={styles.chartHeader}>
                  <View style={styles.chartTitleRow}>
                    <View style={[styles.chartDot, { backgroundColor: '#9C27B0' }]} />
                    <Text style={styles.chartTitle}>{t('notes.sleep') || 'Сон'}</Text>
                  </View>
                  <Text style={styles.chartAverage}>
                    ≈ {(sleepData.reduce((sum, d) => sum + d.sleepHours, 0) / sleepData.filter(d => d.sleepHours > 0).length).toFixed(1)} ч
                  </Text>
                </View>
                <LineChart
                data={{
                  labels: getLabels(),
                  datasets: [{
                    data: sleepData.map(d => d.sleepHours || 0),
                  }],
                }}
                width={screenWidth - 48}
                height={220}
                chartConfig={sleepChartConfig}
                bezier
                style={styles.chart}
                withInnerLines={true}
                withOuterLines={false}
                withVerticalLines={false}
                withHorizontalLines={true}
                fromZero={true}
                yAxisSuffix=" ч"
                yAxisInterval={1}
                segments={4}
              />
              </View>
            </View>
          )}

          {/* График стресса */}
          {stressData.some(d => d.stressLevel > 0) && (
            <View style={styles.chartCard}>
              <View style={styles.chartWrapper}>
                <View style={styles.chartHeader}>
                  <View style={styles.chartTitleRow}>
                    <View style={[styles.chartDot, { backgroundColor: '#F44336' }]} />
                    <Text style={styles.chartTitle}>{t('notes.stress') || 'Стресс'}</Text>
                  </View>
                  <Text style={styles.chartAverage}>
                    ≈ {(stressData.reduce((sum, d) => sum + d.stressLevel, 0) / stressData.filter(d => d.stressLevel > 0).length).toFixed(1)}/10
                  </Text>
                </View>
                <LineChart
                data={{
                  labels: getLabels(),
                  datasets: [
                    {
                      data: stressData.map(d => d.stressLevel || 0),
                    },
                    {
                      data: [10], // Устанавливаем максимальное значение 10
                      withDots: false,
                      strokeWidth: 0,
                    }
                  ],
                }}
                width={screenWidth - 48}
                height={220}
                chartConfig={stressChartConfig}
                bezier
                style={styles.chart}
                withInnerLines={true}
                withOuterLines={false}
                withVerticalLines={false}
                withHorizontalLines={true}
                fromZero={true}
                yAxisSuffix="/10"
                yAxisInterval={2}
                segments={5} // 5 сегментов (0, 2, 4, 6, 8, 10)
              />
              </View>
            </View>
          )}
        </ScrollView>
        
        {/* Индикаторы пагинации - показываем только если графиков больше 1 */}
        {chartCount > 1 && (
          <View style={styles.paginationContainer}>
            {Array.from({ length: chartCount }).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.paginationDot,
                  activeChartIndex === index && styles.paginationDotActive
                ]}
              />
            ))}
          </View>
        )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginHorizontal: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  periodButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  periodButtonActive: {
    backgroundColor: COLORS.primary,
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  periodButtonTextActive: {
    color: '#FFFFFF',
  },
  emptyContainer: {
    paddingVertical: 40,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyImage: {
    width: 200,
    height: 180,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  emptyDescription: {
    fontSize: 15,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 22,
  },
  chartsScroll: {
    paddingBottom: 20,
  },
  chartCard: {
    width: screenWidth,
    alignItems: 'center',
    paddingBottom: 16,
  },
  chartWrapper: {
    width: screenWidth, // Фиксированная ширина для всего контента
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 10,
    width: screenWidth - 48,
  },
  chartTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chartDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  chartAverage: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  chart: {
    borderRadius: 16,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.textLight,
    opacity: 0.3,
  },
  paginationDotActive: {
    backgroundColor: COLORS.primary,
    opacity: 1,
    width: 24,
  },
  // Стили для скелетона
  skeletonChart: {
    width: screenWidth - 48,
    height: 220,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  skeletonLine: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  skeletonDataPoints: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 30,
    height: 180,
  },
  skeletonPoint: {
    position: 'absolute',
  },
  skeletonLabels: {
    position: 'absolute',
    bottom: 10,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

export default WellnessCharts;


