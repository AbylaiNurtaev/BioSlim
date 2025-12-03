import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  Platform,
  PanResponder,
  PanResponderInstance,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../../context/LanguageContext';

// --- КОНСТАНТЫ ---
const COLORS = {
  text: '#111214',
  accent: '#F97316',
  bg: '#FFFFFF',
  border: '#E5E7EB',
};

const THUMB_SIZE = 48; // Компактнее, чтобы трек заполнялся полностью
const { width: windowWidth } = Dimensions.get('window');

// --- ТИПЫ ---
interface Option {
  value: number;
  emoji: string;
  label: string;
  color: string;
  bg: string;
}

interface SleepStressModalProps {
  visible: boolean;
  sleepQuality: number;
  stressLevel: number;
  onClose: () => void;
  onSave: (sleep: number, stress: number) => void;
  onShowFireworks?: () => void; // Callback для запуска фейерверков
}

interface HorizontalSelectorProps {
  value: number;
  onChange: (value: number) => void;
  options: Option[];
  getOption: (v: number) => Option;
  sliderWidth: number; // Передаем ширину
}

// --- ДАННЫЕ ---
const getSleepOptions = (t: (key: string) => string): Option[] => [
  { value: 0, emoji: '😫', label: t('notes.sleepStressModal.options.sleep.terrible'), color: '#EF4444', bg: '#FEE2E2' },
  { value: 2, emoji: '😕', label: t('notes.sleepStressModal.options.sleep.bad'), color: '#F97316', bg: '#FFEDD5' },
  { value: 4, emoji: '😐', label: t('notes.sleepStressModal.options.sleep.average'), color: '#FBBF24', bg: '#FEF3C7' },
  { value: 6, emoji: '😊', label: t('notes.sleepStressModal.options.sleep.good'), color: '#34D399', bg: '#D1FAE5' },
  { value: 8, emoji: '😴', label: t('notes.sleepStressModal.options.sleep.excellent'), color: '#10B981', bg: '#D1FAE5' },
  { value: 10, emoji: '🌟', label: t('notes.sleepStressModal.options.sleep.perfect'), color: '#059669', bg: '#A7F3D0' },
];

const getStressOptions = (t: (key: string) => string): Option[] => [
  { value: 0, emoji: '😎', label: t('notes.sleepStressModal.options.stress.calm'), color: '#10B981', bg: '#D1FAE5' },
  { value: 2, emoji: '😌', label: t('notes.sleepStressModal.options.stress.relaxed'), color: '#34D399', bg: '#D1FAE5' },
  { value: 4, emoji: '😐', label: t('notes.sleepStressModal.options.stress.normal'), color: '#FBBF24', bg: '#FEF3C7' },
  { value: 6, emoji: '😟', label: t('notes.sleepStressModal.options.stress.tense'), color: '#F97316', bg: '#FFEDD5' },
  { value: 8, emoji: '😰', label: t('notes.sleepStressModal.options.stress.stress'), color: '#EF4444', bg: '#FEE2E2' },
  { value: 10, emoji: '🤯', label: t('notes.sleepStressModal.options.stress.panic'), color: '#DC2626', bg: '#FEE2E2' },
];

// --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---
const getOption = (v: number, options: Option[]): Option => {
  if (v >= 9) return options[5];
  if (v >= 7) return options[4];
  if (v >= 5) return options[3];
  if (v >= 3) return options[2];
  if (v >= 1) return options[1];
  return options[0];
};

// ---------------------- HorizontalSelector КОМПОНЕНТ ----------------------

const HorizontalSelector: React.FC<HorizontalSelectorProps> = ({ value, onChange, getOption, sliderWidth }) => {
  const { t } = useLanguage();
  const trackWidth = sliderWidth - THUMB_SIZE;
  const startPositionRef = useRef(0);
  const currentPositionRef = useRef((value / 10) * trackWidth);
  const isDraggingRef = useRef(false);
  const lastValueRef = useRef(value);

  // Animated.Value для позиционирования ползунка
  const position = useRef(new Animated.Value((value / 10) * trackWidth)).current;

  // Синхронизируем ref с текущим значением
  React.useEffect(() => {
    lastValueRef.current = value;
    if (!isDraggingRef.current) {
      const targetPos = (value / 10) * trackWidth;
      currentPositionRef.current = targetPos;
      Animated.spring(position, {
        toValue: targetPos,
        tension: 100,
        friction: 8,
        useNativeDriver: false,
      }).start();
    }
  }, [value, trackWidth]);

  // PanResponder для обработки жестов
  const panResponder = useRef<PanResponderInstance>(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        isDraggingRef.current = true;
        position.stopAnimation();
        // Используем текущую позицию из ref
        startPositionRef.current = currentPositionRef.current;
      },

      onPanResponderMove: (_, gesture) => {
        const rawNewPos = startPositionRef.current + gesture.dx;
        const newPos = Math.min(Math.max(0, rawNewPos), trackWidth);
        
        // Обновляем Animated.Value синхронно
        position.setValue(newPos);
        currentPositionRef.current = newPos;

        // Вычисляем новое значение (0-10)
        const percent = newPos / trackWidth;
        const rounded = Math.round(percent * 10);
        const clamped = Math.min(Math.max(0, rounded), 10);

        // Обновляем состояние только если значение изменилось
        if (clamped !== lastValueRef.current) {
          lastValueRef.current = clamped;
          onChange(clamped);
        }
      },

      onPanResponderRelease: (_, gesture) => {
        // Вычисляем финальную позицию
        const rawNewPos = startPositionRef.current + gesture.dx;
        const finalPos = Math.min(Math.max(0, rawNewPos), trackWidth);
        
        // Вычисляем финальное значение
        const percent = finalPos / trackWidth;
        const finalValue = Math.round(percent * 10);
        const clampedValue = Math.min(Math.max(0, finalValue), 10);
        
        // Обновляем ref перед вызовом onChange
        lastValueRef.current = clampedValue;
        
        // Обновляем состояние
        onChange(clampedValue);
        
        // Фиксируем позицию
        const snapPos = (clampedValue / 10) * trackWidth;
        currentPositionRef.current = snapPos;
        position.setValue(snapPos);
        
        // Сбрасываем флаг после завершения
        setTimeout(() => {
          isDraggingRef.current = false;
        }, 100);
      },
    })
  ).current;

  const selected = getOption(value);
  
  // Интерполяция для ширины заполнения трека — до текущей позиции ползунка,
  // чтобы конец заливки всегда совпадал с кругом
  const fillWidth = position.interpolate({
    inputRange: [0, trackWidth],
    outputRange: [0, trackWidth],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.selectorContainer}>
      <View style={[styles.emojiSection, { backgroundColor: selected.bg }]}>
        <Text style={styles.bigEmoji}>{selected.emoji}</Text>
        <Text style={[styles.emojiLabel, { color: selected.color }]}>{selected.label}</Text>
        <View style={[styles.valueBadge, { backgroundColor: selected.color }]}>
          <Text style={styles.emojiValue}>{value}/10</Text>
        </View>
      </View>

      <View style={[styles.sliderTrack, { width: trackWidth }]}>
        <View style={styles.trackBg} />
        
        {/* Заполненная часть трека с градиентом */}
        <Animated.View style={[styles.trackFill, { width: fillWidth }]}>
          <LinearGradient
            colors={[selected.color, selected.color + 'DD']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFillObject}
          />
        </Animated.View>

        {/* Ползунок */}
        <Animated.View 
          style={[
            styles.thumb, 
            { 
              transform: [{ translateX: position }], 
              borderColor: selected.color,
              shadowColor: selected.color,
            }
          ]} 
          {...panResponder.panHandlers}
        >
          <LinearGradient
            colors={['#FFFFFF', '#F9FAFB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.thumbGradient}
          >
            <View style={[styles.thumbInner, { backgroundColor: selected.color }]} />
          </LinearGradient>
        </Animated.View>
      </View>
    </View>
  );
};
// ---------------------- SleepStressModal КОМПОНЕНТ ----------------------

const SleepStressModal: React.FC<SleepStressModalProps> = ({
  visible,
  sleepQuality,
  stressLevel,
  onClose,
  onSave,
  onShowFireworks,
}) => {
  const { t } = useLanguage();
  const [tempSleep, setTempSleep] = useState(sleepQuality);
  const [tempStress, setTempStress] = useState(stressLevel);
  const modalAnimValue = useRef(new Animated.Value(0)).current;

  const SLIDER_WIDTH = windowWidth * 0.8; // Ширина ползунка
  const SLEEP_OPTIONS = getSleepOptions(t);
  const STRESS_OPTIONS = getStressOptions(t);
  const getSleepOption = (v: number) => getOption(v, SLEEP_OPTIONS);
  const getStressOption = (v: number) => getOption(v, STRESS_OPTIONS);

  React.useEffect(() => {
    if (visible) {
      setTempSleep(sleepQuality);
      setTempStress(stressLevel);
      Animated.spring(modalAnimValue, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(modalAnimValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, sleepQuality, stressLevel]);

  const modalScale = modalAnimValue.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] });

  const handleSave = () => {
    // Запускаем фейерверки через callback
    if (onShowFireworks) {
      onShowFireworks();
    }
    onSave(tempSleep, tempStress);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, { transform: [{ scale: modalScale }], opacity: modalAnimValue }]}>          
          <View style={styles.header}>
            <View style={styles.headerSpacer} />
            <Text style={styles.title}>{t('notes.sleepStressModal.title')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <Text style={styles.sectionTitle}>{t('notes.sleepStressModal.sleepTitle')}</Text>
            <HorizontalSelector 
                value={tempSleep} 
                onChange={setTempSleep} 
                options={SLEEP_OPTIONS} 
                getOption={getSleepOption} 
                sliderWidth={SLIDER_WIDTH}
            />

            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>{t('notes.sleepStressModal.stressTitle')}</Text>
            <HorizontalSelector 
                value={tempStress} 
                onChange={setTempStress} 
                options={STRESS_OPTIONS} 
                getOption={getStressOption} 
                sliderWidth={SLIDER_WIDTH}
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <LinearGradient colors={['#FB923C', COLORS.accent, '#EA580C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveGradient}>
                <Text style={styles.saveText}>{t('notes.sleepStressModal.save')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

// ------------------------- СТИЛИ -------------------------

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(6,10,15,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '92%',
    maxWidth: 480,
    backgroundColor: '#FFF',
    borderRadius: 20,
    overflow: 'hidden',
    paddingBottom: 12,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 18 }, shadowOpacity: 0.18, shadowRadius: 28 }, android: { elevation: 18 } }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerSpacer: { width: 36 },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
    flex: 1,
    textAlign: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  body: { padding: 24, paddingTop: 20 },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 20,
    letterSpacing: -0.5,
  },
  // --- Стили Selector ---
  selectorContainer: { 
    alignItems: 'center', 
    width: '100%',
    marginBottom: 12,
  },
  emojiSection: { 
    alignItems: 'center', 
    marginBottom: 24,
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 20,
    width: '100%',
    gap: 8,
  },
  bigEmoji: { fontSize: 72 },
  emojiLabel: { fontSize: 20, fontWeight: '900', letterSpacing: -0.5 },
  valueBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4,
  },
  emojiValue: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  sliderTrack: {
    height: 8,
    borderRadius: 4,
    position: 'relative',
    overflow: 'visible',
  },
  trackBg: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
  },
  trackFill: {
    position: 'absolute',
    height: '100%',
    borderRadius: 4,
    left: 0,
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: 4,
    marginTop: -(THUMB_SIZE / 2) + 4,
    marginLeft: -THUMB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  thumbGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: THUMB_SIZE / 2,
  },
  thumbInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  // --- Стили Save Button ---
  saveButton: {
    borderRadius: 16,
    overflow: 'hidden',
    alignSelf: 'stretch',
    marginTop: 30, // Увеличенный отступ
  },
  saveGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.3,
  },
});

export default SleepStressModal;