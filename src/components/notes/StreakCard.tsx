import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import LottieView from 'lottie-react-native';
import { CircleQuestionMark } from 'lucide-react-native';
import { COLORS } from '../../constants/colors';
import { useLanguage } from '../../context/LanguageContext';
import StreakInfoModal from './StreakInfoModal';

interface StreakCardProps {
  streak: number; // Количество дней стрикта
  goal?: string; // Цель пользователя
}

const StreakCard: React.FC<StreakCardProps> = ({ streak, goal }) => {
  const { t } = useLanguage();
  const lottieRef = useRef<LottieView>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);

  useEffect(() => {
    // Запускаем анимацию при монтировании
    if (lottieRef.current) {
      lottieRef.current.play();
    }
  }, []);

  // Форматируем текст для количества дней
  const getStreakText = () => {
    if (streak === 0) {
      return t('notes.streak.start') || 'Начните стрикт';
    }
    
    const days = streak;
    const lastDigit = days % 10;
    const lastTwoDigits = days % 100;
    
    // Определяем правильное склонение
    let dayWord = '';
    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
      dayWord = t('notes.streak.daysPlural') || 'дней';
    } else if (lastDigit === 1) {
      dayWord = t('notes.streak.day') || 'день';
    } else if (lastDigit >= 2 && lastDigit <= 4) {
      dayWord = t('notes.streak.dayPlural') || 'дня';
    } else {
      dayWord = t('notes.streak.daysPlural') || 'дней';
    }
    
    return `${days} ${dayWord}`;
  };

  return (
    <View style={styles.card}>
      <View style={styles.content}>
        {/* Анимация огня слева */}
        <View style={styles.animationContainer}>
          <LottieView
            ref={lottieRef}
            source={require('../../../assets/Fire animation.json')}
            autoPlay
            loop
            style={styles.animation}
          />
        </View>
        
        {/* Текст справа */}
        <View style={styles.textContainer}>
          <View style={styles.titleRow}>
            <Text style={styles.streakLabel}>
              {t('notes.streak.title') || 'Стрикт'}
            </Text>
            <TouchableOpacity
              onPress={() => setShowInfoModal(true)}
              style={styles.infoButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <CircleQuestionMark size={18} color={COLORS.textLight} />
            </TouchableOpacity>
          </View>
          <Text style={styles.streakValue}>
            {getStreakText()}
          </Text>
        </View>
      </View>

      {/* Модальное окно с информацией */}
      <StreakInfoModal
        visible={showInfoModal}
        goal={goal || ''}
        onClose={() => setShowInfoModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  animationContainer: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  animation: {
    width: 80,
    height: 80,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  streakLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textLight,
    marginRight: 6,
  },
  infoButton: {
    padding: 2,
  },
  streakValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
  },
});

export default StreakCard;
