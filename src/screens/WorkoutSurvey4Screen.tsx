import React, { useState, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  Image, 
  ImageBackground, 
  Dimensions, 
  Animated 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Check } from 'lucide-react-native'; 
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

// Обновленные константы цветов
const COLORS = {
  background: '#F8F9FA', 
  text: '#1F2937', 
  primary: '#EB6C3E', // Ваш новый акцентный цвет
  secondary: '#FFC107', 
  cardBorder: '#E9ECEF',
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_HEIGHT = 160;

interface WorkoutSurvey4ScreenProps {
  navigation: any;
  route?: any;
}

type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'abs' | 'glutes';

// --- Кастомный Компонент Карточки ---
interface MuscleCardProps {
  group: {
    value: MuscleGroup;
    title: string;
    subtitle?: string;
    image?: any;
    background?: any;
  };
  isSelected: boolean;
  onToggle: (group: MuscleGroup) => void;
}

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const MuscleCard = React.memo(({ group, isSelected, onToggle }: MuscleCardProps) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  
  const handlePress = useCallback(() => {
    onToggle(group.value);
    Animated.spring(scaleAnim, {
      toValue: isSelected ? 1.0 : 1.05,
      useNativeDriver: true,
      friction: 8,
      tension: 100,
    }).start();
  }, [isSelected, group.value, onToggle, scaleAnim]);

  React.useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isSelected ? 1.05 : 1.0,
      useNativeDriver: true,
      friction: 8,
      tension: 100,
    }).start();
  }, [isSelected, scaleAnim]);

  const cardStyle = {
    transform: [{ scale: scaleAnim }],
    borderColor: isSelected ? COLORS.primary : COLORS.cardBorder, // Обновленный цвет бордера
    borderWidth: isSelected ? 3.5 : 1,
    shadowColor: isSelected ? COLORS.primary : '#000',
    shadowOpacity: isSelected ? 0.35 : 0.05,
    shadowRadius: isSelected ? 20 : 8,
    elevation: isSelected ? 10 : 3,
  };

  const Checkbox = () => (
    <View style={styles.checkboxContainer}>
      <LinearGradient
        colors={isSelected 
          ? [COLORS.primary, '#E36A3A'] // Обновленный градиент для чекбокса
          : ['#FFFFFF', '#F8F9FA']}
        style={[
          styles.checkboxOuter,
          isSelected && styles.checkboxOuterSelected,
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={[
          styles.checkboxInner,
          isSelected && styles.checkboxInnerSelected,
        ]}>
          {isSelected && (
            <Check size={18} color="#FFFFFF" strokeWidth={3.5} /> 
          )}
        </View>
      </LinearGradient>
    </View>
  );

  // Единый стиль карточки: как у женщин, но с разными background для мужчин/женщин
  if (group.background) {
    return (
      <AnimatedTouchableOpacity
        style={[styles.muscleCardBase, cardStyle]}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        <ImageBackground
          source={group.background}
          style={styles.cardBackground}
          imageStyle={styles.backgroundImageStyle}
          resizeMode="cover"
        >
          <LinearGradient
            // Чуть сильнее затемняем фон (~+20%)
            colors={['rgba(0,0,0,0.75)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.8)']}
            style={styles.overlayGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />

          <View style={styles.cardContent}>
            <View style={styles.leftContent}>
              <View style={styles.titleWrapper}>
                <Text style={styles.muscleTitleFemale}>{group.title}</Text>
                {group.subtitle && (
                  <Text style={styles.muscleSubtitleFemale}>{group.subtitle}</Text>
                )}
              </View>
              <Checkbox />
            </View>
          </View>
        </ImageBackground>
      </AnimatedTouchableOpacity>
    );
  }

  // Фолбек без background (на всякий случай)
  return (
    <AnimatedTouchableOpacity
      style={[styles.muscleCardBase, styles.muscleCardMale, cardStyle]}
      onPress={handlePress}
      activeOpacity={0.9}
    >
      <View style={styles.cardContent}>
        <View style={styles.leftContentMale}>
          <Text style={styles.muscleTitleMale}>{group.title}</Text>
          <Checkbox />
        </View>
      </View>
    </AnimatedTouchableOpacity>
  );
});

// --- Основной Компонент Экрана ---
const WorkoutSurvey4Screen = ({ navigation, route }: WorkoutSurvey4ScreenProps) => {
  const [selectedGroups, setSelectedGroups] = useState<Set<MuscleGroup>>(new Set());
  const { userProfile, userData } = useOnboarding();
  const { t } = useLanguage();

  const gender = userProfile?.gender || userData?.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';

  const muscleGroups = isMale ? [
    { value: 'chest' as MuscleGroup, title: t('workoutSurvey.muscles.groups.chest.title', 'Грудь'), background: require('../../assets/gym_men/breasts.png') },
    { value: 'back' as MuscleGroup, title: t('workoutSurvey.muscles.groups.back.title', 'Спина'), background: require('../../assets/gym_men/back.png') },
    { value: 'shoulders' as MuscleGroup, title: t('workoutSurvey.muscles.groups.shoulders.title', 'Плечи'), background: require('../../assets/gym_men/shoulders.png') },
    { value: 'legs' as MuscleGroup, title: t('workoutSurvey.muscles.groups.legs.title', 'Ноги'), background: require('../../assets/gym_men/legs.png') },
    { value: 'arms' as MuscleGroup, title: t('workoutSurvey.muscles.groups.arms.title', 'Руки'), background: require('../../assets/gym_men/hands.png') },
    { value: 'abs' as MuscleGroup, title: t('workoutSurvey.muscles.groups.abs.title', 'Пресс'), background: require('../../assets/gym_men/abs.png') },
  ] : [
    { value: 'back' as MuscleGroup, title: t('workoutSurvey.muscles.groups.back.title', 'Спина'), subtitle: t('workoutSurvey.muscles.groups.back.subtitle', 'Широчайшие, ромбовидные'), image: require('../../assets/gym_women/back.png'), background: require('../../assets/gym_women/back-bg.jpg') },
    { value: 'shoulders' as MuscleGroup, title: t('workoutSurvey.muscles.groups.shoulders.title', 'Плечи'), subtitle: t('workoutSurvey.muscles.groups.shoulders.subtitle', 'Дельты, трапеции'), image: require('../../assets/gym_women/shoulder.png'), background: require('../../assets/gym_women/shoulder-bg.jpg') },
    { value: 'arms' as MuscleGroup, title: t('workoutSurvey.muscles.groups.arms.title', 'Руки'), subtitle: t('workoutSurvey.muscles.groups.arms.subtitle', 'Бицепс, трицепс'), image: require('../../assets/gym_women/hands.png'), background: require('../../assets/gym_women/hands-bg.png') },
    { value: 'legs' as MuscleGroup, title: t('workoutSurvey.muscles.groups.legs.title', 'Ноги'), subtitle: t('workoutSurvey.muscles.groups.legs.subtitle', 'Квадрицепс, бицепс бедра'), image: require('../../assets/gym_women/legs.png'), background: require('../../assets/gym_women/legs-bg.jpg') },
    { value: 'glutes' as MuscleGroup, title: t('workoutSurvey.muscles.groups.glutes.title', 'Ягодицы'), subtitle: t('workoutSurvey.muscles.groups.glutes.subtitle', 'Большая, средняя ягодичная'), image: require('../../assets/gym_women/popa.png'), background: require('../../assets/gym_women/popa-bg.png') },
    { value: 'abs' as MuscleGroup, title: t('workoutSurvey.muscles.groups.abs.title', 'Пресс'), subtitle: t('workoutSurvey.muscles.groups.abs.subtitle', 'Прямая, косые мышцы'), image: require('../../assets/gym_women/abs.png'), background: require('../../assets/gym_women/abs-bg.png') },
  ];

  const toggleGroup = useCallback((group: MuscleGroup) => {
    setSelectedGroups(prev => {
      const newSelected = new Set(prev);
      if (newSelected.has(group)) {
        newSelected.delete(group);
      } else {
        newSelected.add(group);
      }
      return newSelected;
    });
  }, []);

  const handleContinue = () => {
    if (selectedGroups.size > 0) {
      // Для домашних/уличных тренировок переходим к выбору инвентаря,
      // для зала — сразу к выбору частоты, а дальше к генерации
      const nextScreen =
        route?.params?.workoutLocation === 'home' || route?.params?.workoutLocation === 'outdoor'
          ? 'WorkoutSurvey5'
          : 'WorkoutSurvey6';

      navigation.navigate(nextScreen, {
        ...route?.params,
        muscleGroups: Array.from(selectedGroups),
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('workoutSurvey.muscles.title', 'Какие группы мышц хотите прокачать?')}</Text>

        <View style={styles.muscleGroupsContainer}>
          {muscleGroups.map((group) => (
            <MuscleCard
              key={group.value}
              group={group as any}
              isSelected={selectedGroups.has(group.value)}
              onToggle={toggleGroup}
            />
          ))}
        </View>
      </ScrollView>

      {selectedGroups.size > 0 && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleContinue}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#1F2937', '#2C3640', '#1F2937']} 
              style={styles.continueButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.continueButtonText}>{t('workoutSurvey.common.continue', 'Продолжить')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

// --- Стили ---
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
    paddingBottom: 160, 
    paddingTop: 8,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  backButtonText: {
    fontSize: 28,
    color: COLORS.text,
    fontWeight: '300',
    lineHeight: 30,
    marginTop: -2,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'left',
    marginBottom: 30,
    letterSpacing: -1.2,
    lineHeight: 40,
    paddingHorizontal: 0,
  },
  muscleGroupsContainer: {
    gap: 16, 
  },
  muscleCardBase: {
    width: '100%',
    alignSelf: 'center',
    height: CARD_HEIGHT,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  muscleCardMale: {
    backgroundColor: '#FFFFFF',
  },
  cardBackground: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  backgroundImageStyle: {
    borderRadius: 24,
  },
  overlayGradient: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    padding: 24,
    position: 'relative', 
    zIndex: 1,
  },
  leftContent: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  titleWrapper: {
    marginBottom: 8,
  },
  muscleTitleFemale: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.8,
    lineHeight: 32,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  muscleSubtitleFemale: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    marginTop: 2,
  },
  leftContentMale: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  muscleTitleMale: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
    lineHeight: 30,
  },
  imageContainerMale: {
    width: 140,
    height: 140,
    position: 'absolute',
    right: 10,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    overflow: 'hidden',
    opacity: 0.8,
  },
  muscleImageMale: {
    width: '100%',
    height: '100%',
  },
  checkboxContainer: {
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  checkboxOuter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    padding: 2.5,
    borderWidth: 0.5,
    borderColor: '#E9ECEF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  checkboxOuterSelected: {
    padding: 1, 
    borderWidth: 0,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 15,
    elevation: 12,
  },
  checkboxInner: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxInnerSelected: {
    backgroundColor: 'transparent',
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
    backgroundColor: 'transparent',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  continueButton: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: 20, // Применяем ваш borderRadius
    overflow: 'hidden',
    shadowColor: '#414D54', // Ваш shadowColor
    shadowOffset: { width: 0, height: 8 }, // Ваш shadowOffset
    shadowOpacity: 0.25, // Ваш shadowOpacity
    shadowRadius: 16, // Ваш shadowRadius
    elevation: 8, // Ваш elevation
  },
  continueButtonGradient: {
    paddingVertical: 20, // Ваш paddingVertical
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    fontSize: 18, // Ваш fontSize
    fontWeight: '700', // Ваш fontWeight
    color: '#FFFFFF',
    letterSpacing: 0.5, // Ваш letterSpacing
  },
});

export default WorkoutSurvey4Screen;