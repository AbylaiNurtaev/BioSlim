import React, { useRef, useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  PanResponder,
  Dimensions,
  Easing,
  Platform,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { useLanguage } from '../../context/LanguageContext';

// Цвета дизайн-системы
const COLORS = {
  text: '#111214',
  accent: '#F97316',
  waterStart: '#60A5FA',
  waterEnd: '#3B82F6',
  bg: '#FFFFFF',
  border: '#E5E7EB',
};

interface WaterModalProps {
  visible: boolean;
  waterIntake: number; // ml
  waterGoal: number; // ml
  wavePhase?: number; // внешняя фаза (можно 0)
  waterAnimValue?: Animated.Value; // для масштабирования модалки (опционально)
  onClose: () => void;
  onSave: () => void;
  onWaterChange: (value: number) => void;
}

const ROUNDING_STEP = 50;

const WaterModal: React.FC<WaterModalProps> = ({
  visible,
  waterIntake,
  waterGoal,
  wavePhase = 0,
  waterAnimValue,
  onClose,
  onSave,
  onWaterChange,
}) => {
  const { t } = useLanguage();
  // размеры окна (поддерживаем поворот)
  const [screen, setScreen] = useState(Dimensions.get('window'));
  useEffect(() => {
    const onChange = ({ window }: { window: any }) => setScreen(window);
    const sub = Dimensions.addEventListener ? Dimensions.addEventListener('change', onChange) : (Dimensions as any).addEventListener('change', onChange);
    return () => {
      if (sub && typeof sub.remove === 'function') {
        sub.remove();
      }
    };
  }, []);

  const TANK_HEIGHT = screen.height * 0.5; // Уменьшили с 0.6 до 0.5
  const TANK_WIDTH = Math.min(screen.width * 0.86, 520);

  // Анимированное значение высоты (в px)
  const animatedWaterHeight = useRef(new Animated.Value((waterIntake / Math.max(1, waterGoal)) * TANK_HEIGHT)).current;
  // Локальное состояние для чтения текущей высоты (для расчёта пути волны)
  const [currentHeight, setCurrentHeight] = useState<number>((waterIntake / Math.max(1, waterGoal)) * TANK_HEIGHT);
  
  // Анимированная фаза волны (непрерывное движение)
  const animatedWavePhase = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    // Запускаем бесконечную анимацию волны
    Animated.loop(
      Animated.timing(animatedWavePhase, {
        toValue: Math.PI * 2,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: false,
      })
    ).start();
  }, []);
  
  const [currentWavePhase, setCurrentWavePhase] = useState(0);
  
  useEffect(() => {
    const id = animatedWavePhase.addListener(({ value }) => setCurrentWavePhase(value));
    return () => animatedWavePhase.removeListener(id);
  }, [animatedWavePhase]);

  useEffect(() => {
    // Целевая высота в px
    const target = (waterIntake / Math.max(1, waterGoal)) * TANK_HEIGHT;
    Animated.spring(animatedWaterHeight, {
      toValue: target,
      // параметры под разную RN-версию: используем упрощённые значения
      stiffness: 120,
      damping: 14,
      mass: 1,
      useNativeDriver: false,
    }).start();
  }, [waterIntake, waterGoal, TANK_HEIGHT, animatedWaterHeight]);

  // слушатель animatedWaterHeight -> обновляем currentHeight
  useEffect(() => {
    const id = animatedWaterHeight.addListener(({ value }) => setCurrentHeight(value));
    return () => {
      animatedWaterHeight.removeListener(id);
    };
  }, [animatedWaterHeight]);

  // если нет внешнего waterAnimValue — создаём временный для модалки
  const modalAnim = useRef(waterAnimValue ?? new Animated.Value(1)).current;
  useEffect(() => {
    // если передали visible, а animation value - локальный - анимируем появление
    if (!waterAnimValue) {
      Animated.timing(modalAnim, {
        toValue: visible ? 1 : 0.9,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [visible, modalAnim, waterAnimValue]);

  const modalScale = modalAnim.interpolate({ inputRange: [0.9, 1], outputRange: [0.96, 1] });

  const waterPercent = Math.min(100, Math.max(0, (waterIntake / Math.max(1, waterGoal)) * 100));
  const formatWater = (ml: number) => new Intl.NumberFormat('ru-RU').format(Math.round(ml));

  // ---- Wave path generation (memoized) ----
  const wavePath = useMemo(() => {
    // currentHeight = px высота воды внутри бака (0..TANK_HEIGHT)
    const baseY = TANK_HEIGHT - currentHeight; // y координата верхнего уровня воды

    // амплитуда зависит от % заполнения (чуть живее в среднем)
    let amplitude = 10 - (Math.abs(waterPercent - 50) / 50) * 4;
    amplitude = Math.max(4, amplitude);

    // шаг по ширине — 6..8px для баланса качества/производительности
    const step = Math.max(6, Math.round(TANK_WIDTH / 90));
    const points: { x: number; y: number }[] = [];

    for (let x = 0; x <= TANK_WIDTH; x += step) {
      const nx = x / TANK_WIDTH;
      const main = Math.sin(nx * Math.PI * 4 + currentWavePhase) * amplitude;
      const second = Math.sin(nx * Math.PI * 7 - currentWavePhase * 1.3) * (amplitude * 0.35);
      const third = Math.sin(nx * Math.PI * 3 + currentWavePhase * 0.7) * (amplitude * 0.2);
      const y = baseY + main + second + third;
      points.push({ x, y });
    }

    // строим путь через квадратичные кривые (Q)
    if (points.length === 0) return '';
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      const cx = (prev.x + cur.x) / 2;
      const cy = (prev.y + cur.y) / 2;
      d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
    }

    // линия до правого края, вниз и в начало — заливаем нижнюю часть
    d += ` L ${TANK_WIDTH.toFixed(1)} ${TANK_HEIGHT.toFixed(1)} L 0 ${TANK_HEIGHT.toFixed(1)} Z`;
    return d;
  }, [currentHeight, TANK_WIDTH, TANK_HEIGHT, currentWavePhase, waterPercent]);

  // ---- PanResponder: управление уровнем воды свайпом вверх/вниз ----
  const latestWaterIntake = useRef(waterIntake);
  const latestWaterGoal = useRef(waterGoal);
  useEffect(() => {
    latestWaterIntake.current = waterIntake;
    latestWaterGoal.current = waterGoal;
  }, [waterIntake, waterGoal]);

  const startIntake = useRef(0);
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (_evt) => {
        startIntake.current = latestWaterIntake.current;
      },
      onPanResponderMove: (_evt, gestureState) => {
        const goal = Math.max(1, latestWaterGoal.current);
        // движение -dy вверх увеличивает воду
        const deltaPercent = (-gestureState.dy / TANK_HEIGHT) * 100;
        const deltaValue = (deltaPercent / 100) * goal;
        const raw = startIntake.current + deltaValue;
        const clamped = Math.max(0, Math.min(goal, raw));
        const rounded = Math.round(clamped / ROUNDING_STEP) * ROUNDING_STEP;
        onWaterChange(rounded);
      },
      onPanResponderRelease: () => {
        startIntake.current = 0;
      },
      onPanResponderTerminate: () => {
        startIntake.current = 0;
      },
    })
  ).current;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ scale: modalScale }],
              width: Math.min(screen.width * 0.94, 680),
              maxWidth: 680,
            },
          ]}
        >
           <View style={styles.header}>
             <View style={styles.headerSpacer} />
             <Text style={styles.title}>{t('notes.waterModal.title')}</Text>
             <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
               <Text style={styles.closeText}>✕</Text>
             </TouchableOpacity>
           </View>

          <View style={styles.body}>
            <View style={styles.instruction}>
              <Text style={styles.instructionText}>{t('notes.waterModal.instruction')}</Text>
            </View>

             <View style={styles.tankRow} {...panResponder.panHandlers}>
               <View style={[styles.tankWrap, { width: TANK_WIDTH, height: TANK_HEIGHT }]}>
                 <Svg width={TANK_WIDTH} height={TANK_HEIGHT} style={styles.svg}>
                   <Defs>
                     {/* Градиент для воды */}
                     <SvgLinearGradient id="waterGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                       <Stop offset="0%" stopColor={COLORS.waterStart} stopOpacity="0.95" />
                       <Stop offset="50%" stopColor={COLORS.waterEnd} stopOpacity="0.9" />
                       <Stop offset="100%" stopColor="#2563EB" stopOpacity="0.85" />
                     </SvgLinearGradient>
                   </Defs>
                   
                   {/* фон бака */}
                   <Path 
                     d={`M0,0 L${TANK_WIDTH},0 L${TANK_WIDTH},${TANK_HEIGHT} L0,${TANK_HEIGHT} Z`} 
                     fill="#F8FAFC" 
                     stroke={COLORS.border} 
                     strokeWidth={2} 
                   />
                   
                   {/* вода с градиентом */}
                   {waterPercent > 0 && wavePath.length > 0 && (
                     <>
                       <Path d={wavePath} fill="url(#waterGradient)" />
                       {/* Стеклянный эффект - блик */}
                       <Path 
                         d={wavePath} 
                         fill="white" 
                         opacity={0.15} 
                       />
                     </>
                   )}
                 </Svg>
                 
                 {/* Метки внутри бака слева */}
                 <View style={styles.innerMarkers}>
                   {[0, 500, 1000, 1500, 2000].map((ml) => {
                     const yPosition = TANK_HEIGHT - (ml / waterGoal) * TANK_HEIGHT;
                     return (
                       <View key={ml} style={[styles.innerMarker, { top: yPosition }]}>
                         <View style={styles.innerMarkerLine} />
                         <Text style={styles.innerMarkerText}>{ml}</Text>
                       </View>
                     );
                   })}
                 </View>

                {/* Надписи поверх бака */}
                <View style={styles.overlayText}>
                  <View style={styles.topBlock}>
                    <Text style={styles.smallLabel}>{t('notes.waterModal.current')}</Text>
                    <View style={styles.valueRow}>
                      <Text style={styles.bigValue}>{formatWater(waterIntake)}</Text>
                      <Text style={styles.unit}>mL</Text>
                    </View>
                  </View>

                  <View style={styles.centerBlock}>
                    <View style={styles.percentBadge}>
                      <Text style={styles.percentText}>{Math.round(waterPercent)}%</Text>
                    </View>
                  </View>

                  <View style={styles.bottomBlock}>
                    <View style={styles.goalRow}>
                      <Text style={styles.smallLabel}>{t('notes.waterModal.goal')}</Text>
                      <Text style={styles.goalValue}>{formatWater(waterGoal)} mL</Text>
                    </View>
                  </View>
                 </View>
               </View>
             </View>

             <View style={styles.buttonsRow}>
               <TouchableOpacity 
                 style={styles.waterAddButton} 
                 onPress={() => {
                   const newValue = Math.min(waterGoal, waterIntake + 250);
                   onWaterChange(newValue);
                 }} 
                 activeOpacity={0.85}
               >
                 <View style={styles.waterAddContent}>
                   <Text style={styles.waterAddText}>+</Text>
                   <Image 
                     source={require('../../../assets/icons/coup_of_water.png')} 
                     style={styles.waterAddIcon}
                     resizeMode="contain"
                   />
                 </View>
               </TouchableOpacity>
               
               <View style={styles.buttonSpacer} />
               
               <TouchableOpacity style={styles.saveButton} onPress={onSave} activeOpacity={0.85}>
                 <LinearGradient colors={['#FB923C', COLORS.accent, '#EA580C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveGradient}>
                  <Text style={styles.saveText}>{t('notes.waterModal.save')}</Text>
                </LinearGradient>
              </TouchableOpacity>
             </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(6,10,15,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    overflow: 'hidden',
    paddingBottom: 12,
    // тени
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.18,
        shadowRadius: 28,
      },
      android: {
        elevation: 18,
      },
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
  headerSpacer: {
    width: 36,
  },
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
  closeText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  body: {
    padding: 16,
  },
  instruction: {
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#FFF7ED',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  instructionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    opacity: 0.7,
  },
  tankRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  tankWrap: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.border,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 28,
    elevation: 10,
    position: 'relative',
    backgroundColor: '#F8FAFC',
  },
  svg: {
    // пустой стиль чтобы SVG корректно рендерился
  },
  overlayText: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: 28,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    pointerEvents: 'none', // не блокируем жесты
  },
  topBlock: {
    alignItems: 'center',
  },
  smallLabel: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 6,
  },
  bigValue: {
    fontSize: 56,
    fontWeight: '900',
    color: COLORS.text,
    marginRight: 8,
  },
  unit: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 22,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
  },
  percentText: {
    fontSize: 40,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -1,
  },
  bottomBlock: {
    alignItems: 'center',
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 18,
  },
  goalValue: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  waterAddButton: {
    width: '20%',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  waterAddContent: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
  },
  waterAddIcon: {
    width: 32,
    height: 32,
  },
  waterAddText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111214',
    lineHeight: 24,
  },
  buttonSpacer: {
    width: 12,
  },
  saveButton: {
    flex: 1,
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
  saveGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    minHeight: 50,
  },
  saveText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.3,
  },
  // Внутренние метки
  innerMarkers: {
    position: 'absolute',
    left: 8,
    top: 0,
    bottom: 0,
    justifyContent: 'space-between',
    pointerEvents: 'none',
  },
  innerMarker: {
    position: 'absolute',
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  innerMarkerLine: {
    width: 12,
    height: 1,
    backgroundColor: COLORS.border,
  },
  innerMarkerText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.text,
    opacity: 0.5,
  },
});

export default WaterModal;
