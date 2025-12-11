import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, PanResponder, Animated, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface WorkoutSurvey3ScreenProps {
  navigation: any;
  route?: any;
}

const WorkoutSurvey3Screen = ({ navigation, route }: WorkoutSurvey3ScreenProps) => {
  const [fitnessLevel, setFitnessLevel] = useState(3); // от 1 до 5
  const [isDragging, setIsDragging] = useState(false);
  const dragAngle = useRef(-90); // угол по умолчанию для уровня 3
  const buttonAnimation = useRef(new Animated.Value(1)).current;
  const { t } = useLanguage();

  // Конвертация уровня (1-5) в угол
  const levelToAngle = (level: number) => {
    const startAngle = -150;
    const endAngle = -30;
    const normalizedLevel = (level - 1) / 4; // 0 to 1
    return startAngle + normalizedLevel * (endAngle - startAngle);
  };

  const levels = [
    { value: 1, label: t('workoutSurvey.level.levels.1.label', 'Новичок'), description: t('workoutSurvey.level.levels.1.desc', 'Только начинаю') },
    { value: 2, label: t('workoutSurvey.level.levels.2.label', 'Начальный'), description: t('workoutSurvey.level.levels.2.desc', 'Иногда тренируюсь') },
    { value: 3, label: t('workoutSurvey.level.levels.3.label', 'Средний'), description: t('workoutSurvey.level.levels.3.desc', 'Регулярно тренируюсь') },
    { value: 4, label: t('workoutSurvey.level.levels.4.label', 'Продвинутый'), description: t('workoutSurvey.level.levels.4.desc', 'Тренируюсь часто') },
    { value: 5, label: t('workoutSurvey.level.levels.5.label', 'Атлет'), description: t('workoutSurvey.level.levels.5.desc', 'Профессиональный уровень') },
  ];

  const currentLevel = levels.find(l => l.value === fitnessLevel) || levels[2];

  // Размеры и параметры дуги
  const centerX = SCREEN_WIDTH / 2;
  const centerY = 300;
  const radius = 140;
  const strokeWidth = 20;
  const startAngle = -150; // градусы
  const endAngle = -30; // градусы


  // Конвертация угла в координаты
  const angleToCoords = (angle: number) => {
    const rad = (angle * Math.PI) / 180;
    return {
      x: centerX + radius * Math.cos(rad),
      y: centerY + radius * Math.sin(rad),
    };
  };

  // Создаем путь дуги (фон)
  const createArcPath = (startAngle: number, endAngle: number) => {
    const start = angleToCoords(startAngle);
    const end = angleToCoords(endAngle);
    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
    
    return `
      M ${start.x} ${start.y}
      A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}
    `;
  };

  // PanResponder для перетаскивания
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setIsDragging(true);
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        
        // Вычисляем угол относительно центра дуги
        const dx = locationX - centerX;
        const dy = locationY - centerY;
        let angle = Math.atan2(dy, dx) * (180 / Math.PI);
        
        // Ограничиваем угол в диапазоне дуги
        if (angle < startAngle) angle = startAngle;
        if (angle > endAngle) angle = endAngle;
        
        dragAngle.current = angle;
        
        // Находим ближайший уровень
        let closestLevel = 1;
        let minDistance = Infinity;
        
        for (let level = 1; level <= 5; level++) {
          const levelAngle = levelToAngle(level);
          const distance = Math.abs(angle - levelAngle);
          
          if (distance < minDistance) {
            minDistance = distance;
            closestLevel = level;
          }
        }
        
        if (closestLevel !== fitnessLevel) {
          setFitnessLevel(closestLevel);
        }
      },
      onPanResponderRelease: () => {
        setIsDragging(false);
      },
      onPanResponderTerminate: () => {
        setIsDragging(false);
      },
    })
  ).current;

  const handleContinue = () => {
    navigation.navigate('WorkoutSurvey4', {
      ...route?.params,
      fitnessLevel: fitnessLevel,
    });
  };

  const currentAngle = levelToAngle(fitnessLevel);
  const currentCoords = angleToCoords(currentAngle);
  const activeArcPath = createArcPath(startAngle, currentAngle);
  const inactiveArcPath = createArcPath(startAngle, endAngle);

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
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{t('workoutSurvey.level.title', 'Какой у вас уровень физической подготовки?')}</Text>
        <Text style={styles.helpText}>{t('workoutSurvey.level.subtitle', 'Перетащите для настройки')}</Text>

        {/* Дуговой слайдер */}
        <View 
          style={styles.sliderContainer} 
          {...panResponder.panHandlers}
        >
          <Svg width={SCREEN_WIDTH} height={400}>
            {/* Фоновая дуга (неактивная) */}
            <Path
              d={inactiveArcPath}
              stroke="#E5E7EB"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            
            {/* Активная дуга */}
            <Path
              d={activeArcPath}
              stroke="#EB6C3E"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            
            {/* Метки уровней */}
            {levels.map((level) => {
              const angle = levelToAngle(level.value);
              const coords = angleToCoords(angle);
              const isActive = level.value <= fitnessLevel;
              
              return (
                <G key={level.value}>
                  <Circle
                    cx={coords.x}
                    cy={coords.y}
                    r={6}
                    fill={isActive ? '#FFFFFF' : '#D1D5DB'}
                  />
                </G>
              );
            })}
            
            {/* Кликабельные зоны для меток */}
            {levels.map((level) => {
              const angle = levelToAngle(level.value);
              const coords = angleToCoords(angle);
              
              return (
                <Circle
                  key={`touch-${level.value}`}
                  cx={coords.x}
                  cy={coords.y}
                  r={30}
                  fill="transparent"
                  onPress={() => setFitnessLevel(level.value)}
                />
              );
            })}
            
            {/* Ручка слайдера */}
            <Circle
              cx={currentCoords.x}
              cy={currentCoords.y}
              r={18}
              fill="#EB6C3E"
              stroke="#FFFFFF"
              strokeWidth={4}
            />
            <Circle
              cx={currentCoords.x}
              cy={currentCoords.y}
              r={8}
              fill="#FFFFFF"
            />
          </Svg>

          {/* Большая цифра в центре */}
          <View style={styles.centerContent}>
            <Text style={styles.levelNumber}>{fitnessLevel}</Text>
            <Text style={styles.levelLabel}>{currentLevel.label}</Text>
          </View>
        </View>

          <Text style={styles.description}>{currentLevel.description}</Text>
      </View>

      {/* Кнопка Продолжить */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleContinue}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#1F2937', '#2C3640']}
            style={styles.continueButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.continueButtonText}>{t('workoutSurvey.common.continue', 'Продолжить')}</Text>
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
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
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
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -1,
    lineHeight: 42,
  },
  helpText: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
    marginBottom: 40,
  },
  sliderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  centerContent: {
    position: 'absolute',
    top: 200,
    alignItems: 'center',
  },
  levelNumber: {
    fontSize: 120,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 120,
  },
  levelLabel: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 8,
  },
  description: {
    fontSize: 18,
    color: COLORS.textLight,
    textAlign: 'center',
    marginTop: 20,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    zIndex: 10,
  },
  continueButton: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#414D54',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  continueButtonGradient: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

export default WorkoutSurvey3Screen;
