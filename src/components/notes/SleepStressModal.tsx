import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  Platform,
  ScrollView,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import WheelPicker from 'react-native-wheely';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../../context/LanguageContext';

// --- КОНСТАНТЫ ---
const COLORS = {
  text: '#111214',
  textLight: '#6B7280',
  accent: '#F97316',
  bg: '#FFFFFF',
  border: '#E5E7EB',
};

const { width: windowWidth, height: windowHeight } = Dimensions.get('window');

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
  sleepHours: number;
  stressLevel: number;
  onClose: () => void;
  onSave: (sleep: number, stress: number, hours: number) => void;
  onShowFireworks?: () => void; // Callback для запуска фейерверков
}

interface HorizontalSelectorProps {
  value: number;
  onChange: (value: number) => void;
  options: Option[];
  getOption: (v: number) => Option;
  sliderWidth: number; // Передаем ширину
  maxValue: number; // Максимальное значение (10 для стресса, 12 для сна)
}

// --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---
// Конвертация часов сна (1-12) в значение 0-10
const convertHoursToQuality = (hours: number): number => {
  // hours: 1-12, результат: 0-10
  if (hours <= 1) return 0;
  if (hours >= 12) return 10;
  return Math.round(((hours - 1) / 11) * 10);
};

// Получение эмоджи для сна в зависимости от часов (более частые переходы для плавной смены)
const getSleepEmoji = (hours: number): string => {
  if (hours >= 9.5) return '😴'; // Отлично
  if (hours >= 7.5) return '😊'; // Хорошо
  if (hours >= 5.5) return '😐'; // Средне
  if (hours >= 3.5) return '😟'; // Плохо
  if (hours >= 2) return '😵'; // Очень плохо
  return '😵'; // Минимум
};

// Получение эмоджи для стресса в зависимости от значения (более частые переходы для плавной смены)
const getStressEmoji = (value: number): string => {
  if (value >= 8.5) return '🤯'; // Паника
  if (value >= 6.5) return '😰'; // Стресс
  if (value >= 4.5) return '😟'; // Напряженный
  if (value >= 2.5) return '😐'; // Нормальный
  if (value >= 0.5) return '😌'; // Спокойный
  return '😌'; // Минимум
};

// Конвертация значения 0-10 в уровень стресса (текст)
const convertQualityToStressLevel = (quality: number): 'низкий' | 'средний' | 'высокий' => {
  if (quality >= 7) return 'высокий';
  if (quality >= 3) return 'средний';
  return 'низкий';
};

// Конвертация уровня стресса (текст) в значение 0-10
const convertStressLevelToQuality = (level: string): number => {
  const normalized = level.toLowerCase();
  if (normalized.includes('высок') || normalized.includes('high') || normalized.includes('panic') || normalized.includes('stress')) return 8;
  if (normalized.includes('средн') || normalized.includes('normal') || normalized.includes('medium') || normalized.includes('tense')) return 5;
  return 2; // низкий
};

// ---------------------- Picker Counter КОМПОНЕНТ ----------------------

interface PickerCounterProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  values: number[];
  unit: string;
}

const PickerCounter: React.FC<PickerCounterProps> = ({ label, value, onChange, values, unit }) => {
  // Находим индекс с защитой от -1
  const getSelectedIndex = () => {
    const index = values.indexOf(value);
    // Если значение не найдено, ищем ближайшее
    if (index === -1) {
      // Находим ближайшее значение
      const closest = values.reduce((prev, curr) => 
        Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev
      );
      return values.indexOf(closest);
    }
    return index;
  };

  return (
    <View style={styles.pickerColumn}>
      <View style={styles.pickerBox}>
        {Platform.OS === 'ios' ? (
          <Picker
            selectedValue={value}
            onValueChange={(v) => onChange(Number(v))}
            style={styles.picker}
            itemStyle={styles.pickerItem}
          >
            {values.map(v => (
              <Picker.Item key={`val-${v}`} label={String(v)} value={v} />
            ))}
          </Picker>
        ) : (
          <WheelPicker
            selectedIndex={getSelectedIndex()}
            options={values.map(v => String(v))}
            onChange={(index) => onChange(values[index])}
            containerStyle={styles.wheelPickerContainer}
            itemTextStyle={styles.wheelPickerText}
            selectedIndicatorStyle={styles.wheelPickerIndicator}
            itemHeight={44}
            decelerationRate="fast"
          />
        )}
      </View>
      <Text style={styles.pickerUnit}>{unit}</Text>
    </View>
  );
};
// ---------------------- SleepStressModal КОМПОНЕНТ ----------------------

const SleepStressModal: React.FC<SleepStressModalProps> = ({
  visible,
  sleepHours,
  stressLevel,
  onClose,
  onSave,
  onShowFireworks,
}) => {
  const { t } = useLanguage();
  // Используем переданное количество часов, округляя до 0.1
  const initialSleepHours = useMemo(() => {
    return Math.round(sleepHours * 10) / 10;
  }, [sleepHours]);
  
  // Конвертируем качество стресса (0-10) в значение для пикера (0-10)
  const initialStressValue = useMemo(() => {
    return Math.round(stressLevel);
  }, [stressLevel]);
  
  const [tempSleepHours, setTempSleepHours] = useState(initialSleepHours);
  const [tempStressValue, setTempStressValue] = useState(initialStressValue);
  const modalAnimValue = useRef(new Animated.Value(0)).current;

  // Эмоджи, которые меняются в зависимости от выбранных значений
  const sleepEmoji = useMemo(() => getSleepEmoji(tempSleepHours), [tempSleepHours]);
  const stressEmoji = useMemo(() => getStressEmoji(tempStressValue), [tempStressValue]);

  // Генерируем значения для пикеров
  const sleepHoursValues = useMemo(() => {
    const values: number[] = [];
    // От 1 до 12 часов с шагом 0.5
    for (let h = 1; h <= 12; h += 0.5) {
      values.push(Math.round(h * 10) / 10);
    }
    return values;
  }, []);

  const stressValues = useMemo(() => {
    // От 0 до 10 с шагом 1
    const values: number[] = [];
    for (let v = 0; v <= 10; v += 1) {
      values.push(v);
    }
    return values;
  }, []);

  React.useEffect(() => {
    if (visible) {
      // Обновляем значения при открытии модалки
      setTempSleepHours(initialSleepHours);
      setTempStressValue(Math.round(stressLevel));
      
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
  }, [visible, initialSleepHours, stressLevel]);

  const modalScale = modalAnimValue.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] });

  const handleSave = () => {
    // Конвертируем часы обратно в качество (0-10)
    const sleepQualityValue = convertHoursToQuality(tempSleepHours);
    // Значение стресса уже в формате 0-10
    const stressValue = tempStressValue;
    
    // Запускаем фейерверки через callback
    if (onShowFireworks) {
      onShowFireworks();
    }
    onSave(sleepQualityValue, stressValue, tempSleepHours);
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
            {/* Эмоджи сверху */}
            <View style={styles.emojiHeader}>
              <View style={styles.emojiContainer}>
                <Text style={styles.emojiText}>{sleepEmoji}</Text>
                <Text style={styles.emojiLabel}>{String(t('notes.sleepStressModal.sleepTitle'))}</Text>
              </View>
              <View style={styles.emojiContainer}>
                <Text style={styles.emojiText}>{stressEmoji}</Text>
                <Text style={styles.emojiLabel}>{String(t('notes.sleepStressModal.stressTitle'))}</Text>
              </View>
            </View>

            <View style={styles.pickersRow}>
              <PickerCounter
                label={String(t('notes.sleepStressModal.sleepTitle'))}
                value={tempSleepHours}
                onChange={setTempSleepHours}
                values={sleepHoursValues}
                unit={String(t('notes.sleepStressModal.hours') || 'ч')}
              />

              <PickerCounter
                label={String(t('notes.sleepStressModal.stressTitle'))}
                value={tempStressValue}
                onChange={setTempStressValue}
                values={stressValues}
                unit={String(t('notes.sleepStressModal.outOf10') || 'из 10')}
              />
            </View>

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
    maxHeight: Math.min(windowHeight * 0.75, 600), // 75% высоты экрана, но не более 600px
    backgroundColor: '#FFF',
    borderRadius: 20,
    overflow: 'hidden',
    paddingBottom: 12,
    ...Platform.select({ 
      ios: { 
        shadowColor: '#000', 
        shadowOffset: { width: 0, height: 18 }, 
        shadowOpacity: 0.18, 
        shadowRadius: 28 
      }, 
      android: { 
        elevation: 18,
      } 
    }),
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
  body: { 
    padding: 28, 
    paddingTop: 24,
  },
  emojiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  emojiContainer: {
    alignItems: 'center', 
    flex: 1,
  },
  emojiText: {
    fontSize: 56,
    marginBottom: 10,
  },
  emojiLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  pickersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
    marginBottom: 32,
  },
  pickerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  pickerBox: {
    width: '100%',
    height: 44 * 5,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(17, 24, 39, 0.08)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  picker: {
    width: '100%',
    height: 44 * 5,
  },
  pickerItem: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
  },
  wheelPickerContainer: {
    width: '100%',
    height: 44 * 5,
  },
  wheelPickerText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  wheelPickerIndicator: {
    backgroundColor: 'rgba(249, 115, 22, 0.05)',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: 'rgba(17, 24, 39, 0.1)',
  },
  pickerUnit: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textLight,
  },
  // --- Стили Save Button ---
  saveButton: {
    borderRadius: 16,
    overflow: 'hidden',
    alignSelf: 'stretch',
    marginTop: 8,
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