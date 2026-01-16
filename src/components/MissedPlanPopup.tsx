import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useLanguage } from '../context/LanguageContext';
import { X, Calendar, AlertCircle } from 'lucide-react-native';

interface MissedPlanPopupProps {
  visible: boolean;
  dateKey: string; // YYYY-MM-DD
  onClose: () => void;
  onAcknowledge: () => void;
}

const AnimatedView = Animated.createAnimatedComponent(View);

const MissedPlanPopup: React.FC<MissedPlanPopupProps> = ({
  visible,
  dateKey,
  onClose,
  onAcknowledge,
}) => {
  const { t, language } = useLanguage();
  const screen = Dimensions.get('window');

  // Анимации
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  const overlayOpacity = useSharedValue(0);
  const [isInteractable, setIsInteractable] = React.useState(false);

  useEffect(() => {
    if (visible) {
      // Небольшая задержка перед включением взаимодействия для плавности
      const timer = setTimeout(() => setIsInteractable(true), 50);
      overlayOpacity.value = withTiming(1, {
        duration: 200,
        easing: Easing.out(Easing.ease),
      });
      scale.value = withSpring(1, {
        damping: 15,
        stiffness: 200,
      });
      opacity.value = withTiming(1, {
        duration: 300,
        easing: Easing.out(Easing.ease),
      });
      
      return () => clearTimeout(timer);
    } else {
      // Отключаем взаимодействие СРАЗУ при закрытии
      setIsInteractable(false);
      // Быстро скрываем попап при закрытии
      overlayOpacity.value = withTiming(0, {
        duration: 150,
        easing: Easing.in(Easing.ease),
      });
      scale.value = withTiming(0, {
        duration: 150,
        easing: Easing.in(Easing.ease),
      });
      opacity.value = withTiming(0, {
        duration: 150,
        easing: Easing.in(Easing.ease),
      });
    }
  }, [visible, overlayOpacity, scale, opacity]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const modalStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  // Форматирование даты
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr + 'T00:00:00');
      const locale = language === 'en' ? 'en-US' : language === 'kz' ? 'kk-KZ' : 'ru-RU';
      return date.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        weekday: 'long',
      });
    } catch (e) {
      return dateStr;
    }
  };

  const handleAcknowledge = () => {
    // Отключаем взаимодействие сразу перед закрытием
    setIsInteractable(false);
    // onAcknowledge уже закрывает попап, не нужно вызывать onClose
    onAcknowledge();
  };

  const handleClose = () => {
    // Отключаем взаимодействие сразу перед закрытием
    setIsInteractable(false);
    onClose();
  };

  // Если Modal не должен быть виден, не рендерим его вообще
  // Это предотвращает блокировку взаимодействия с остальным интерфейсом
  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
      hardwareAccelerated
      presentationStyle="overFullScreen"
    >
      <AnimatedView 
        style={[styles.overlay, overlayStyle]} 
        pointerEvents={visible && isInteractable ? 'auto' : 'none'}
      >
        <TouchableOpacity
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={handleClose}
          disabled={!isInteractable || !visible}
        >
          <AnimatedView style={[styles.modalContainer, modalStyle]}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={(e) => e.stopPropagation()}
              style={styles.modalContent}
              disabled={!isInteractable || !visible}
            >
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.iconContainer}>
                  <LinearGradient
                    colors={['#F97316', '#EF4444']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.iconGradient}
                  >
                    <AlertCircle size={28} color="#FFFFFF" strokeWidth={2.5} />
                  </LinearGradient>
                </View>
                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  disabled={!isInteractable || !visible}
                >
                  <X size={20} color="#6B7280" strokeWidth={2.5} />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <View style={styles.content}>
                <Text style={styles.title}>
                  {t('missedPlan.title') || 'План не выполнен'}
                </Text>
                <Text style={styles.subtitle}>
                  {t('missedPlan.subtitle') || 'Вы не выполнили план за следующий день:'}
                </Text>

                {/* Date Card */}
                <View style={styles.dateCard}>
                  <Calendar size={20} color="#F97316" strokeWidth={2} />
                  <Text style={styles.dateText}>{formatDate(dateKey)}</Text>
                </View>

                <Text style={styles.message}>
                  {t('missedPlan.message') || 
                    'Не расстраивайтесь! Продолжайте двигаться к своей цели. Каждый день - это новая возможность.'}
                </Text>
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleAcknowledge}
                  activeOpacity={0.8}
                  disabled={!isInteractable || !visible}
                >
                  <LinearGradient
                    colors={['#F97316', '#EF4444']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.buttonGradient}
                  >
                    <Text style={styles.primaryButtonText}>
                      {t('missedPlan.button') || 'Понятно'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </AnimatedView>
        </TouchableOpacity>
      </AnimatedView>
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
  overlayTouchable: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    width: '100%',
    overflow: 'hidden',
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
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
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
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 22,
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3F2',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#991B1B',
    flex: 1,
  },
  message: {
    fontSize: 15,
    fontWeight: '400',
    color: '#374151',
    lineHeight: 22,
    textAlign: 'center',
  },
  actions: {
    paddingHorizontal: 20,
    paddingBottom: 20,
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

export default MissedPlanPopup;

