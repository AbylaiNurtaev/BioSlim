import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Slider } from '@miblanchard/react-native-slider';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService } from '../services/api';

const getTodayDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const SleepStressScreen = ({ navigation, route }: any) => {
  const { authToken } = useOnboarding();
  const [sleepHours, setSleepHours] = useState(7);
  const [stressLevel, setStressLevel] = useState(5);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Получаем дату из параметров навигации или используем сегодня
  const selectedDate = route?.params?.selectedDate || getTodayDate();

  // Загружаем данные при открытии
  useEffect(() => {
    loadDateData();
  }, [selectedDate]);

  const formatDateDisplay = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('ru-RU', { 
      day: 'numeric', 
      month: 'long',
      year: 'numeric'
    });
  };

  const loadDateData = async () => {
    if (!authToken) {
      setIsLoading(false);
      return;
    }

    try {
      const result = await apiService.getWellnessByDate(authToken, selectedDate);

      console.log('SleepStressScreen - API result:', JSON.stringify(result, null, 2));

      if (result.success) {
        // Обрабатываем разные структуры ответа
        const wellnessLog = result.data?.data || result.data;
        
        console.log('SleepStressScreen - Wellness log:', wellnessLog);

        if (wellnessLog && wellnessLog.sleepHours && wellnessLog.stressLevel) {
          // Загружаем сохраненные данные
          const sleepValue = parseFloat(wellnessLog.sleepHours);
          
          // Проверяем корректность
          if (!isNaN(sleepValue) && sleepValue > 0) {
            setSleepHours(sleepValue);
            console.log('Sleep hours set to:', sleepValue);
          } else {
            console.log('Invalid sleep hours, keeping default');
          }
          
          // Конвертируем текстовый уровень стресса в числовой
          const stressMap: { [key: string]: number } = {
            'низкий': 2,
            'средний': 5,
            'высокий': 8,
          };
          const stressValue = stressMap[wellnessLog.stressLevel];
          if (stressValue !== undefined) {
            setStressLevel(stressValue);
            console.log('Stress level set to:', stressValue);
          }
        } else {
          console.log('No wellness data found for this date');
        }
      }
    } catch (error) {
      console.error('Error loading wellness data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSleepQuality = (hours: number) => {
    if (hours < 5) return { text: 'Очень плохой сон', emoji: '😴', color: '#EF4444' };
    if (hours < 6) return { text: 'Недостаточно сна', emoji: '😪', color: '#F59E0B' };
    if (hours < 7) return { text: 'Можно лучше', emoji: '😊', color: '#10B981' };
    if (hours <= 8) return { text: 'Отличный сон!', emoji: '😴', color: '#10B981' };
    return { text: 'Слишком много сна', emoji: '😴', color: '#F59E0B' };
  };

  const getStressLevel = (level: number) => {
    if (level <= 3) return { text: 'Низкий стресс', emoji: '😌', color: '#10B981' };
    if (level <= 6) return { text: 'Умеренный стресс', emoji: '😐', color: '#F59E0B' };
    return { text: 'Высокий стресс', emoji: '😰', color: '#EF4444' };
  };

  // Конвертируем числовой уровень стресса в текстовый для API
  const convertStressLevelToText = (level: number): 'низкий' | 'средний' | 'высокий' => {
    if (level <= 3) return 'низкий';
    if (level <= 6) return 'средний';
    return 'высокий';
  };

  const getRecommendations = () => {
    const recommendations = [];

    if (sleepHours < 7) {
      recommendations.push('💤 Постарайтесь спать больше для лучшего восстановления');
      recommendations.push('🥩 Увеличьте потребление белка на 15-20г для компенсации');
    }

    if (stressLevel > 6) {
      recommendations.push('🧘 Добавьте легкую растяжку или медитацию');
      recommendations.push('🥗 Увеличьте потребление овощей и клетчатки');
      recommendations.push('💊 Рассмотрите прием магния и витамина B');
    }

    if (sleepHours < 6 && stressLevel > 6) {
      recommendations.push('⚠️ Высокий стресс + мало сна = снизьте интенсивность тренировок');
    }

    if (sleepHours >= 7 && stressLevel <= 3) {
      recommendations.push('🎉 Отличное состояние! Можете увеличить интенсивность тренировок');
    }

    return recommendations;
  };

  const handleSave = async () => {
    if (!authToken) {
      Alert.alert('Ошибка', 'Необходимо войти в систему');
      return;
    }

    setIsSaving(true);

    try {
      const stressLevelText = convertStressLevelToText(stressLevel);

      const result = await apiService.logWellness(authToken, {
        date: selectedDate,
        sleepHours: sleepHours.toFixed(1),
        stressLevel: stressLevelText,
      });

      setIsSaving(false);

      if (result.success) {
        const recommendations = getRecommendations();
        
        // Вызываем callback для обновления графиков, если он передан
        const onRefresh = route?.params?.onRefresh;
        if (onRefresh) {
          onRefresh();
        }
        
        Alert.alert(
          'Данные сохранены! ✓',
          recommendations.length > 0 
            ? `Рекомендации:\n\n${recommendations.join('\n\n')}`
            : 'У вас отличные показатели!',
          [
            { text: 'OK', onPress: () => navigation.goBack() }
          ]
        );
      } else {
        Alert.alert('Ошибка', result.error || 'Не удалось сохранить данные');
      }
    } catch (error: any) {
      setIsSaving(false);
      Alert.alert('Ошибка', 'Произошла ошибка при сохранении');
      console.error('Save error:', error);
    }
  };

  const sleepQuality = getSleepQuality(sleepHours);
  const stressInfo = getStressLevel(stressLevel);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Загрузка данных...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackButton onPress={() => navigation.goBack()} />

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.emoji}>😴</Text>
            <Text style={styles.title}>Сон и стресс</Text>
            <Text style={styles.subtitle}>
              {formatDateDisplay(selectedDate)}
            </Text>
            <Text style={styles.subtitleSmall}>
              Оцените качество сна и уровень стресса
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.sliderSection}>
              <View style={styles.labelRow}>
                <Text style={styles.sliderLabel}>Сколько часов вы спали?</Text>
                <View style={[styles.badge, { backgroundColor: sleepQuality.color }]}>
                  <Text style={styles.badgeText}>{sleepQuality.emoji} {sleepQuality.text}</Text>
                </View>
              </View>
              
              <View style={styles.valueContainer}>
                <Text style={styles.valueText}>
                  {!isNaN(sleepHours) && sleepHours > 0 ? sleepHours.toFixed(1) : '7.0'}
                </Text>
                <Text style={styles.valueLabel}>часов</Text>
              </View>

              <Slider
                containerStyle={styles.slider}
                minimumValue={3}
                maximumValue={12}
                step={0.5}
                value={sleepHours}
                onValueChange={(value) => setSleepHours(Array.isArray(value) ? value[0] : value)}
                minimumTrackTintColor={COLORS.primary}
                maximumTrackTintColor="#E5E7EB"
                thumbTintColor={COLORS.primary}
                trackStyle={styles.sliderTrack}
                thumbStyle={styles.sliderThumb}
              />

              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>3ч</Text>
                <Text style={styles.scaleLabel}>12ч</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sliderSection}>
              <View style={styles.labelRow}>
                <Text style={styles.sliderLabel}>Уровень стресса</Text>
                <View style={[styles.badge, { backgroundColor: stressInfo.color }]}>
                  <Text style={styles.badgeText}>{stressInfo.emoji} {stressInfo.text}</Text>
                </View>
              </View>
              
              <View style={styles.valueContainer}>
                <Text style={styles.valueText}>
                  {!isNaN(stressLevel) && stressLevel > 0 ? stressLevel : '5'}
                </Text>
                <Text style={styles.valueLabel}>из 10</Text>
              </View>

              <Slider
                containerStyle={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={stressLevel}
                onValueChange={(value) => setStressLevel(Array.isArray(value) ? value[0] : value)}
                minimumTrackTintColor={COLORS.primary}
                maximumTrackTintColor="#E5E7EB"
                thumbTintColor={COLORS.primary}
                trackStyle={styles.sliderTrack}
                thumbStyle={styles.sliderThumb}
              />

              <View style={styles.scaleLabels}>
                <Text style={styles.scaleLabel}>Низкий</Text>
                <Text style={styles.scaleLabel}>Высокий</Text>
              </View>
            </View>
          </View>

          {getRecommendations().length > 0 && (
            <View style={styles.recommendationsCard}>
              <Text style={styles.recommendationsTitle}>💡 Рекомендации</Text>
              {getRecommendations().map((rec, index) => (
                <Text key={index} style={styles.recommendationText}>
                  {rec}
                </Text>
              ))}
            </View>
          )}

          <View style={styles.bottomSpacer} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={isSaving ? ['#9CA3AF', '#6B7280'] : ['#414D54', '#2d3640']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientButton}
          >
            <Text style={styles.saveButtonText}>
              {isSaving ? 'Сохранение...' : 'Сохранить'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textLight,
  },
  content: {
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitleSmall: {
    fontSize: 15,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sliderSection: {
    marginBottom: 8,
  },
  labelRow: {
    marginBottom: 20,
  },
  sliderLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  valueContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  valueText: {
    fontSize: 56,
    fontWeight: '800',
    color: COLORS.text,
  },
  valueLabel: {
    fontSize: 18,
    color: COLORS.textLight,
    marginTop: 4,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderTrack: {
    height: 6,
    borderRadius: 3,
  },
  sliderThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  scaleLabel: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  recommendationsCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  recommendationsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  recommendationText: {
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.text,
    marginBottom: 12,
  },
  bottomSpacer: {
    height: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  saveButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#414D54',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  gradientButton: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

export default SleepStressScreen;
