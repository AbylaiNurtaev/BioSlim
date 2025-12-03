import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
  Share,
  PanResponder,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface BodyTransformResultScreenProps {
  navigation: any;
  route: {
    params: {
      originalImage: string;
      transformedImage: string;
      currentWeight: number;
      targetWeight: number;
      weightDelta: number;
      direction: string;
    };
  };
}

const BodyTransformResultScreen = ({ navigation, route }: BodyTransformResultScreenProps) => {
  const { originalImage, transformedImage, currentWeight, targetWeight, weightDelta, direction } = route.params;
  const { t } = useLanguage();
  const [showComparison, setShowComparison] = useState(true);
  const [sliderPosition, setSliderPosition] = useState(0.5); // 0 = полностью "До", 1 = полностью "После"
  const [isDragging, setIsDragging] = useState(false); // Флаг для блокировки скролла
  const sliderAnim = useRef(new Animated.Value(0.5)).current;
  const sliderRef = useRef(0.5);
  const scrollViewRef = useRef<ScrollView>(null);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Блокируем скролл только если движение горизонтальное (dx больше чем dy)
        const isHorizontal = Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
        if (isHorizontal) {
          setIsDragging(true); // Блокируем скролл
        }
        return isHorizontal;
      },
      onPanResponderGrant: (evt) => {
        sliderAnim.setOffset(sliderRef.current);
        setIsDragging(true); // Блокируем скролл при начале жеста
        evt.stopPropagation();
      },
      onPanResponderMove: (evt, gestureState) => {
        evt.stopPropagation();
        const newValue = Math.max(0, Math.min(1, sliderRef.current + gestureState.dx / (SCREEN_WIDTH - 48)));
        sliderAnim.setValue(newValue - sliderRef.current);
        setSliderPosition(newValue);
      },
      onPanResponderRelease: (evt) => {
        evt.stopPropagation();
        sliderAnim.flattenOffset();
        sliderRef.current = sliderPosition;
        setIsDragging(false); // Разблокируем скролл
      },
      onPanResponderTerminate: (evt) => {
        evt.stopPropagation();
        sliderAnim.flattenOffset();
        sliderRef.current = sliderPosition;
        setIsDragging(false); // Разблокируем скролл
      },
      onPanResponderTerminationRequest: () => false, // Не позволяем прерывать жест
    })
  ).current;

  const handleShare = async () => {
    try {
      const deltaText = `${weightDelta > 0 ? '+' : ''}${weightDelta}кг`;
      const message = t('bodyTransformResult.shareMessage')
        .replace('{current}', currentWeight.toString())
        .replace('{target}', targetWeight.toString())
        .replace('{delta}', deltaText);
      await Share.share({
        message,
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('bodyTransformResult.title')}</Text>
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShare}
          activeOpacity={0.7}
        >
          <Text style={styles.shareIcon}>↗</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isDragging}
        nestedScrollEnabled={true}
      >
        <Text style={styles.title}>{t('bodyTransformResult.mainTitle')}</Text>
        <Text style={styles.subtitle}>
          {weightDelta < 0 ? t('bodyTransformResult.subtitleLose') : t('bodyTransformResult.subtitleGain')}
        </Text>

        {/* Статистика */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('bodyTransformResult.current')}</Text>
            <Text style={styles.statValue}>{currentWeight} кг</Text>
          </View>
          <View style={styles.arrowContainer}>
            <Text style={styles.arrow}>→</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('bodyTransformResult.target')}</Text>
            <Text style={styles.statValue}>{targetWeight} кг</Text>
          </View>
          <View style={[styles.statCard, styles.deltaCard]}>
            <Text style={styles.statLabel}>{t('bodyTransformResult.change')}</Text>
            <Text style={[
              styles.statValue,
              weightDelta > 0 ? styles.statPositive : styles.statNegative
            ]}>
              {weightDelta > 0 ? '+' : ''}{weightDelta} кг
            </Text>
          </View>
        </View>

        {/* Переключатель режимов просмотра */}
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.toggleButton, showComparison && styles.toggleButtonActive]}
            onPress={() => setShowComparison(true)}
            activeOpacity={0.7}
          >
            <Text style={[styles.toggleText, showComparison && styles.toggleTextActive]}>
              {t('bodyTransformResult.comparison')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, !showComparison && styles.toggleButtonActive]}
            onPress={() => setShowComparison(false)}
            activeOpacity={0.7}
          >
            <Text style={[styles.toggleText, !showComparison && styles.toggleTextActive]}>
              {t('bodyTransformResult.result')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Изображения */}
        {showComparison ? (
          <View style={styles.sliderContainer}>
            {/* Подписи над фотографией */}
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>{t('bodyTransformResult.before')}</Text>
              <Text style={styles.sliderLabel}>{t('bodyTransformResult.after')}</Text>
            </View>
            
            <View 
              style={styles.imageContainer}
              {...panResponder.panHandlers}
            >
              {/* Оригинальное изображение (До) - слева */}
              <View style={[styles.imageHalf, { width: `${sliderPosition * 100}%` }]}>
                <Image 
                  source={{ uri: originalImage }} 
                  style={styles.sliderImage}
                  resizeMode="cover"
                />
              </View>
              
              {/* Трансформированное изображение (После) - справа */}
              <View style={[styles.imageHalf, styles.imageAfter, { width: `${(1 - sliderPosition) * 100}%` }]}>
                <Image 
                  source={{ uri: `data:image/png;base64,${transformedImage}` }} 
                  style={styles.sliderImage}
                  resizeMode="cover"
                />
              </View>
              
              {/* Вертикальный слайдер */}
              <Animated.View
                style={[
                  styles.sliderLine,
                  {
                    left: sliderAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
                pointerEvents="none"
              >
                <View style={styles.sliderHandle}>
                  <View style={styles.sliderHandleInner} />
                  <View style={styles.sliderArrows}>
                    <Text style={styles.sliderArrow}>◄</Text>
                    <Text style={styles.sliderArrow}>►</Text>
                  </View>
                </View>
              </Animated.View>
            </View>
          </View>
        ) : (
          <View style={styles.singleImageContainer}>
            <Image source={{ uri: `data:image/png;base64,${transformedImage}` }} style={styles.fullImage} />
          </View>
        )}

        {/* Информация */}
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            {t('bodyTransformResult.info')}
          </Text>
        </View>

        {/* Кнопки действий */}
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.navigate('ProfileScreen')}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#EB6C3E', '#EA580C']}
            style={styles.buttonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.primaryButtonText}>{t('bodyTransformResult.startJourney')}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.secondaryButtonText}>{t('bodyTransformResult.tryAnotherWeight')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 24,
    color: COLORS.text,
    fontWeight: '300',
    lineHeight: 24,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  shareButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareIcon: {
    fontSize: 20,
    color: COLORS.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#000000',
    marginBottom: 8,
    letterSpacing: -1,
    lineHeight: 42,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
    marginBottom: 24,
    lineHeight: 24,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: 100,
    backgroundColor: '#E8EDF3',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  deltaCard: {
    width: '100%',
    flexBasis: '100%',
  },
  statLabel: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#000000',
  },
  statPositive: {
    color: '#10B981',
  },
  statNegative: {
    color: '#EB6C3E',
  },
  arrowContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  arrow: {
    fontSize: 24,
    color: COLORS.textLight,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#E8EDF3',
    borderRadius: 16,
    padding: 4,
    marginBottom: 24,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#FFFFFF',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  toggleTextActive: {
    color: COLORS.text,
  },
  sliderContainer: {
    marginBottom: 24,
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 0.75,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#E8EDF3',
    position: 'relative',
    flexDirection: 'row',
  },
  imageHalf: {
    height: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  imageAfter: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'flex-end',
  },
  sliderImage: {
    width: SCREEN_WIDTH - 48,
    height: '100%',
  },
  sliderLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: '#FFFFFF',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  sliderHandle: {
    position: 'absolute',
    top: '50%',
    left: -20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  sliderHandleInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#000000',
  },
  sliderArrows: {
    position: 'absolute',
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sliderArrow: {
    fontSize: 10,
    color: '#000000',
    fontWeight: '700',
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  sliderLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  comparisonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  imageWrapper: {
    flex: 1,
  },
  imageLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  image: {
    width: '100%',
    aspectRatio: 0.75,
    borderRadius: 16,
    backgroundColor: '#E8EDF3',
  },
  singleImageContainer: {
    marginBottom: 24,
  },
  fullImage: {
    width: '100%',
    aspectRatio: 0.75,
    borderRadius: 20,
    backgroundColor: '#E8EDF3',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF7ED',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#EA580C',
    lineHeight: 20,
  },
  primaryButton: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#EB6C3E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonGradient: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textLight,
  },
});

export default BodyTransformResultScreen;

