import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

interface WorkoutSurvey5ScreenProps {
  navigation: any;
  route?: any;
}

type Equipment = 'dumbbells' | 'barbell' | 'kettlebells' | 'resistance_bands' | 'pull_up_bar' | 'chair' | 'sofa' | 'bag' | 'towel' | 'yoga_mat' | 'jump_rope' | 'roller' | 'wheel_roller' | 'bottle' | 'none';

const WorkoutSurvey5Screen = ({ navigation, route }: WorkoutSurvey5ScreenProps) => {
  const [selectedEquipment, setSelectedEquipment] = useState<Set<Equipment>>(new Set());
  const { t } = useLanguage();

  const equipmentList = [
    {
      value: 'dumbbells' as Equipment,
      title: t('workoutSurvey.equipment.items.dumbbells', 'Гантели'),
      image: require('../../assets/gym_set/dumbles.png'),
      gradient: ['#3B82F6', '#2563EB'],
    },
    {
      value: 'barbell' as Equipment,
      title: t('workoutSurvey.equipment.items.barbell', 'Штанга'),
      image: require('../../assets/gym_set/Barbell.png'),
      gradient: ['#8B5CF6', '#7C3AED'],
    },
    {
      value: 'kettlebells' as Equipment,
      title: t('workoutSurvey.equipment.items.kettlebells', 'Гири'),
      image: require('../../assets/gym_set/Kettlebell.png'),
      gradient: ['#F59E0B', '#D97706'],
    },
    {
      value: 'resistance_bands' as Equipment,
      title: t('workoutSurvey.equipment.items.resistance_bands', 'Резинки спортивные'),
      image: require('../../assets/gym_set/Resistance.png'),
      gradient: ['#10B981', '#059669'],
    },
    {
      value: 'pull_up_bar' as Equipment,
      title: t('workoutSurvey.equipment.items.pull_up_bar', 'Турник'),
      image: require('../../assets/gym_set/Pull Up.png'),
      gradient: ['#F43F5E', '#DC2626'],
    },
    {
      value: 'chair' as Equipment,
      title: t('workoutSurvey.equipment.items.chair', 'Стул'),
      image: require('../../assets/gym_set/chair.png'),
      gradient: ['#06B6D4', '#0891B2'],
    },
    {
      value: 'sofa' as Equipment,
      title: t('workoutSurvey.equipment.items.sofa', 'Диван'),
      image: require('../../assets/gym_set/sofa.png'),
      gradient: ['#EC4899', '#DB2777'],
    },
    {
      value: 'bag' as Equipment,
      title: t('workoutSurvey.equipment.items.bag', 'Сумка'),
      image: require('../../assets/gym_set/bag.png'),
      gradient: ['#14B8A6', '#0D9488'],
    },
    {
      value: 'towel' as Equipment,
      title: t('workoutSurvey.equipment.items.towel', 'Полотенце'),
      image: require('../../assets/gym_set/polotence.png'),
      gradient: ['#A855F7', '#9333EA'],
    },
    {
      value: 'yoga_mat' as Equipment,
      title: t('workoutSurvey.equipment.items.yoga_mat', 'Коврик для йоги'),
      image: require('../../assets/gym_set/Yoga.png'),
      gradient: ['#84CC16', '#65A30D'],
    },
    {
      value: 'jump_rope' as Equipment,
      title: t('workoutSurvey.equipment.items.jump_rope', 'Скакалка'),
      image: require('../../assets/gym_set/skakalka.png'),
      gradient: ['#F97316', '#EA580C'],
    },
    {
      value: 'roller' as Equipment,
      title: t('workoutSurvey.equipment.items.roller', 'Ролик'),
      image: require('../../assets/gym_set/roller.png'),
      gradient: ['#6366F1', '#4F46E5'],
    },
    {
      value: 'wheel_roller' as Equipment,
      title: t('workoutSurvey.equipment.items.wheel_roller', 'Колесо для пресса'),
      image: require('../../assets/gym_set/wheel roller.png'),
      gradient: ['#EF4444', '#DC2626'],
    },
    {
      value: 'bottle' as Equipment,
      title: t('workoutSurvey.equipment.items.bottle', 'Бутылка'),
      image: require('../../assets/gym_set/bottle.png'),
      gradient: ['#06B6D4', '#0891B2'],
    },
  ];

  const toggleEquipment = (equipment: Equipment) => {
    const newSelected = new Set(selectedEquipment);
    if (equipment === 'none') {
      // Если выбрали "Без инвентаря", очищаем остальные
      newSelected.clear();
      newSelected.add('none');
    } else {
      // Если выбрали что-то другое, убираем "Без инвентаря"
      newSelected.delete('none');
      if (newSelected.has(equipment)) {
        newSelected.delete(equipment);
      } else {
        newSelected.add(equipment);
      }
    }
    setSelectedEquipment(newSelected);
  };

  const handleContinue = () => {
    if (selectedEquipment.size > 0) {
      navigation.navigate('WorkoutSurvey6', {
        ...route?.params,
        equipment: Array.from(selectedEquipment),
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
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
        <View style={styles.header}>
          <Text style={styles.title}>{t('workoutSurvey.equipment.title', 'Какой инвентарь у вас есть?')}</Text>
        </View>

        <View style={styles.optionsContainer}>
          {equipmentList.map((item) => {
            const isSelected = selectedEquipment.has(item.value);
            return (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.equipmentCard,
                  isSelected && styles.equipmentCardSelected,
                ]}
                onPress={() => toggleEquipment(item.value)}
                activeOpacity={0.7}
              >
                {/* Левая часть - изображение */}
                <View style={styles.imageSection}>
                  <Image 
                    source={item.image}
                    style={styles.equipmentImage}
                    resizeMode="contain"
                  />
                </View>

                {/* Правая часть - текст */}
                <View style={styles.contentSection}>
                  <Text style={styles.equipmentTitle}>
                    {item.title}
                  </Text>
                </View>

                {/* Крестик для выбранных */}
                {isSelected && (
                  <View style={styles.crossSection}>
                    <Text style={styles.crossIcon}>✕</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Кнопка Продолжить */}
      {selectedEquipment.size > 0 && (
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
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 28,
    color: COLORS.text,
    fontWeight: '300',
    lineHeight: 28,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 120,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 32,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#000000',
    textAlign: 'left',
    letterSpacing: -1,
    lineHeight: 42,
  },
  optionsContainer: {
    gap: 16,
  },
  equipmentCard: {
    width: '100%',
    height: 100,
    borderRadius: 20,
    backgroundColor: '#E8EDF3',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  equipmentCardSelected: {
    backgroundColor: '#E8EDF3',
    borderColor: '#EB6C3E',
  },
  imageSection: {
    width: 76,
    height: 76,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  equipmentImage: {
    width: 64,
    height: 64,
  },
  contentSection: {
    flex: 1,
    justifyContent: 'center',
  },
  equipmentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  crossSection: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  crossIcon: {
    fontSize: 24,
    fontWeight: '400',
    color: '#1F2937',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    backgroundColor: COLORS.background,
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

export default WorkoutSurvey5Screen;

