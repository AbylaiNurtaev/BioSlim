import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useLanguage } from '../../context/LanguageContext';
import { X } from 'lucide-react-native';

interface StreakInfoModalProps {
  visible: boolean;
  goal: string; // Цель пользователя: 'muscle_gain', 'fat_loss', 'weight_loss', 'похудение', 'набор массы', и т.д.
  onClose: () => void;
}

const StreakInfoModal: React.FC<StreakInfoModalProps> = ({
  visible,
  goal,
  onClose,
}) => {
  const { t } = useLanguage();
  const lottieRef = useRef<LottieView>(null);

  useEffect(() => {
    // Запускаем анимацию огня при открытии
    if (visible && lottieRef.current) {
      lottieRef.current.play();
    }
  }, [visible]);

  // Определяем, какая цель у пользователя
  const isMuscleGain = 
    goal === 'muscle_gain' || 
    goal === 'набор массы' || 
    goal === 'набор веса' ||
    goal === 'gain';
  
  const isWeightLoss = 
    goal === 'fat_loss' || 
    goal === 'weight_loss' || 
    goal === 'похудение' || 
    goal === 'снижение веса' ||
    goal === 'lose';

  // Получаем текст в зависимости от цели
  const getTitle = () => {
    return t('notes.streak.info.title') || 'Как работает стрикт?';
  };

  const getDescription = () => {
    if (isMuscleGain) {
      return t('notes.streak.info.muscleGain.description') || 
        'Для набора массы стрикт считается выполненным, если вы выполнили план по калориям, не ниже чем на 250 ккал от вашей дневной нормы.';
    } else if (isWeightLoss) {
      return t('notes.streak.info.weightLoss.description') || 
        'Для похудения стрикт считается выполненным, если вы не перевыполнили план более чем на 250 ккал от вашей дневной нормы. При этом важно, чтобы вы отсканировали еду минимум 3 раза за день.';
    } else {
      return t('notes.streak.info.default.description') || 
        'Стрикт отслеживает ежедневное выполнение вашего плана по калориям.';
    }
  };

  const getRules = () => {
    if (isMuscleGain) {
      return [
        t('notes.streak.info.muscleGain.rule1') || 'Выполняйте план по калориям',
        t('notes.streak.info.muscleGain.rule2') || 'Не ниже чем на 250 ккал от нормы',
        t('notes.streak.info.muscleGain.rule3') || '1 день = 1 балл',
      ];
    } else if (isWeightLoss) {
      return [
        t('notes.streak.info.weightLoss.rule1') || 'Не перевыполняйте план более чем на 250 ккал',
        t('notes.streak.info.weightLoss.rule2') || 'Отсканируйте еду минимум 3 раза за день',
        t('notes.streak.info.weightLoss.rule3') || '1 день = 1 балл',
      ];
    } else {
      return [
        t('notes.streak.info.default.rule1') || 'Выполняйте план по калориям',
        t('notes.streak.info.default.rule2') || '1 день = 1 балл',
      ];
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View
          style={styles.modalContent}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerSpacer} />
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={20} color="#6B7280" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.content}>
            {/* Анимация по центру */}
            <View style={styles.animationContainer}>
              <LottieView
                ref={lottieRef}
                source={require('../../../assets/Fire animation.json')}
                autoPlay
                loop
                style={styles.animation}
              />
            </View>

            <Text style={styles.title}>
              {getTitle()}
            </Text>

            <Text style={styles.description}>
              {getDescription()}
            </Text>

            {/* Rules */}
            <View style={styles.rulesContainer}>
              <Text style={styles.rulesTitle}>
                {t('notes.streak.info.rulesTitle') || 'Правила:'}
              </Text>
              {getRules().map((rule, index) => (
                <View key={index} style={styles.ruleItem}>
                  <View style={styles.ruleBullet} />
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#F97316', '#EF4444']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.primaryButtonText}>
                  {t('notes.streak.info.button') || 'Понятно'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: 20,
    paddingBottom: 8,
  },
  headerSpacer: {
    flex: 1,
  },
  animationContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  animation: {
    width: 120,
    height: 120,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    paddingTop: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    fontWeight: '400',
    color: '#374151',
    lineHeight: 24,
    marginBottom: 24,
    textAlign: 'center',
  },
  rulesContainer: {
    marginBottom: 20,
  },
  rulesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  ruleBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F97316',
    marginTop: 8,
    marginRight: 12,
  },
  ruleText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '400',
    color: '#374151',
    lineHeight: 22,
  },
  actions: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  primaryButton: {
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#F97316',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  buttonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default StreakInfoModal;
