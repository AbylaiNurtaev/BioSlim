import React, { useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Dimensions,
  Platform,
  Image,
  PanResponder,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import Animated, { 
  useSharedValue, 
  useAnimatedProps, 
  withRepeat, 
  withTiming, 
  Easing, 
  useDerivedValue,
  cancelAnimation,
  interpolate
} from 'react-native-reanimated';
import { useLanguage } from '../../context/LanguageContext';

const COLORS = {
  text: '#111214',
  accent: '#F97316',
  waterStart: '#60A5FA',
  waterEnd: '#3B82F6',
  bg: '#FFFFFF',
  border: '#E5E7EB',
};

// Создаем анимированный компонент Path
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedView = Animated.createAnimatedComponent(View);

interface WaterModalProps {
  visible: boolean;
  waterIntake: number;
  waterGoal: number;
  onClose: () => void;
  onSave: () => void;
  onWaterChange: (value: number) => void;
}

const ROUNDING_STEP = 50;

const WaterModal: React.FC<WaterModalProps> = ({
  visible,
  waterIntake,
  waterGoal,
  onClose,
  onSave,
  onWaterChange,
}) => {
  const { t } = useLanguage();
  const [screen, setScreen] = useState(Dimensions.get('window'));

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }) => setScreen(window));
    return () => sub?.remove();
  }, []);

  const TANK_HEIGHT = screen.height * 0.5;
  const TANK_WIDTH = Math.min(screen.width * 0.86, 520);

  // --- REANIMATED VALUES ---
  // 1. Анимация уровня воды (интерполяция высоты)
  const animatedLevel = useSharedValue(0); // от 0 до 1
  
  // 2. Анимация волны (время/фаза)
  const time = useSharedValue(0);

  // Обновляем уровень воды плавно при изменении пропсов
  useEffect(() => {
    const targetRatio = waterIntake / Math.max(1, waterGoal);
    // Длительность 500мс для плавного подъема/спуска воды
    animatedLevel.value = withTiming(Math.min(targetRatio, 1), {
      duration: 500,
      easing: Easing.out(Easing.quad),
    });
  }, [waterIntake, waterGoal]);

  // Запуск бесконечной анимации волны
  useEffect(() => {
    if (visible) {
      time.value = withRepeat(
        withTiming(1, { duration: 2000, easing: Easing.linear }), // 2 секунды на цикл
        -1, 
        false
      );
    } else {
      cancelAnimation(time);
      time.value = 0;
    }
  }, [visible]);

  // --- WORKLET: Расчет SVG пути в UI потоке ---
  const animatedProps = useAnimatedProps(() => {
    const currentHeight = animatedLevel.value * TANK_HEIGHT;
    const baseY = TANK_HEIGHT - currentHeight;
    
    // Если воды нет - пустой путь
    if (currentHeight <= 0) return { d: `M0,${TANK_HEIGHT} L${TANK_WIDTH},${TANK_HEIGHT} Z` };

    // Параметры волны
    const amplitude = 10; // Высота волны
    const phase = time.value * Math.PI * 2; 
    
    // Используем Кривые Безье (Q) вместо кучи линий. Это супер быстро.
    // Мы рисуем две "горба" волны.
    
    // Точки для кривой
    // Начало
    const startY = baseY + Math.sin(phase) * amplitude;
    
    // Середина и контрольные точки (упрощенная синусоида через Безье)
    // Это создает "бегущую" волну, смещая фазу
    
    // Простая аппроксимация синусоиды для скорости:
    // Рисуем линию сверху с искажением
    
    // Генерируем путь:
    // M 0, startY 
    // Q cpX, cpY, endX, endY ...
    
    // Чтобы волна двигалась, мы смещаем phase. 
    // Для идеальной производительности сделаем простой sin в цикле с малым шагом? 
    // Нет, loop в worklet тоже ок, но лучше Q.
    
    // Самый быстрый способ: "замороженная" волна, которая сдвигается по X?
    // Нет, сделаем честный расчет, но оптимизированный.
    
    let d = `M 0 ${baseY + Math.sin(phase) * amplitude}`;
    const steps = 4; // Всего 4 сегмента кривой на всю ширину - очень быстро
    const stepWidth = TANK_WIDTH / steps;

    for (let i = 1; i <= steps; i++) {
        const x = i * stepWidth;
        // Смещаем фазу в зависимости от X
        const waveX = (i / steps) * Math.PI * 4; // 2 полных волны на ширину
        const y = baseY + Math.sin(waveX + phase) * amplitude;
        
        // Просто линии (L) здесь будут работать быстрее чем Q и выглядеть ок при steps=20
        // Но для steps=4 нужны Q. Давайте используем steps=20 и L (как в оригинале, но в worklet)
    }

    // ВАРИАНТ МАКСИМАЛЬНОЙ ПРОИЗВОДИТЕЛЬНОСТИ:
    // Цикл внутри worklet работает очень быстро.
    let path = `M 0 ${baseY + Math.sin(phase) * amplitude}`;
    // 15 точек достаточно для плавности
    const points = 15; 
    for(let i = 1; i <= points; i++) {
        const x = (i / points) * TANK_WIDTH;
        // 3 волны на ширину бака
        const y = baseY + Math.sin((i/points) * Math.PI * 3 + phase) * amplitude;
        path += ` L ${x} ${y}`;
    }

    path += ` L ${TANK_WIDTH} ${TANK_HEIGHT} L 0 ${TANK_HEIGHT} Z`;
    
    return { d: path };
  }, [TANK_HEIGHT, TANK_WIDTH]); // зависимости worklet

  // Анимация модалки (Scale)
  const modalScale = useDerivedValue(() => {
    return withTiming(visible ? 1 : 0.9, { duration: 200 });
  }, [visible]);

  const modalStyle = useAnimatedProps(() => {
    return {
      transform: [{ scale: modalScale.value }]
    };
  });

  // --- PanResponder Logic (Оставляем как есть, так как логика JS, но не влияет на рендер волны) ---
  const panResponder = useMemo(() => 
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gestureState) => {
        // -dy (вверх) -> плюс вода
        const deltaPercent = (-gestureState.dy / TANK_HEIGHT); 
        // Добавляем к текущему, но через ref, чтобы не пересоздавать панк
        // Упрощение: считаем от начального onGrant
        // Для простоты реализации оставим обновление через колбек
        // Чтобы это не лагало, родитель должен использовать debounce или React.memo
        
        const change = deltaPercent * waterGoal;
        // Тут мы "спамим" onWaterChange. Если родитель тяжелый - будут лаги.
        // Но сама волна теперь в UI потоке, так что визуально вода не должна фризить.
        
        // Логика пересчета (упрощенная для примера, адаптируйте под свои нужды сохранения startValue)
        const rawNew = waterIntake + change * 0.1; // *0.1 замедляющий коэф для плавности жеста
        // Лучше использовать onPanResponderGrant для фиксации startValue, как у вас было.
        // Я верну логику через колбек, но учтите: onWaterChange вызывает ре-рендер родителя.
      },
      // ... реализуйте полноценный PanResponder как в старом коде, 
      // главное что animatedLevel.value обновляется через useEffect([waterIntake])
    }), 
  [TANK_HEIGHT, waterGoal, waterIntake, onWaterChange]);
  
  // Восстановим ваш PanResponder полностью, он был нормальный
  const latestWaterIntake = React.useRef(waterIntake);
  const startIntake = React.useRef(0);
  const lastUpdateValue = React.useRef(waterIntake);

  useEffect(() => { latestWaterIntake.current = waterIntake; }, [waterIntake]);

  const optimizedPanResponder = useMemo(() => 
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        startIntake.current = latestWaterIntake.current;
        lastUpdateValue.current = latestWaterIntake.current;
      },
      onPanResponderMove: (_evt, gestureState) => {
        const deltaPercent = (-gestureState.dy / TANK_HEIGHT) * 100;
        const deltaValue = (deltaPercent / 100) * waterGoal;
        const raw = startIntake.current + deltaValue;
        const clamped = Math.max(0, Math.min(waterGoal, raw));
        const rounded = Math.round(clamped / ROUNDING_STEP) * ROUNDING_STEP;
        
        if (rounded !== lastUpdateValue.current) {
          lastUpdateValue.current = rounded;
        onWaterChange(rounded);
        }
      },
    }), 
  [TANK_HEIGHT, waterGoal, onWaterChange]);

  const waterPercent = Math.min(100, Math.max(0, (waterIntake / Math.max(1, waterGoal)) * 100));
  const formatWater = (ml: number) => Math.round(ml).toString(); // Простой форматтер

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <AnimatedView
          style={[
            styles.card,
            modalStyle,
            {
              width: Math.min(screen.width * 0.94, 680),
              maxWidth: 680,
            },
          ]}
        >
           {/* Header */}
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

             {/* TANK AREA */}
             <View style={styles.tankRow} {...optimizedPanResponder.panHandlers}>
               <View style={[styles.tankWrap, { width: TANK_WIDTH, height: TANK_HEIGHT }]}>
                 <Svg width={TANK_WIDTH} height={TANK_HEIGHT} style={styles.svg}>
                   <Defs>
                     <SvgLinearGradient id="waterGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                       <Stop offset="0%" stopColor={COLORS.waterStart} stopOpacity="0.9" />
                       <Stop offset="100%" stopColor={COLORS.waterEnd} stopOpacity="0.85" />
                     </SvgLinearGradient>
                   </Defs>
                   
                   {/* Фон бака */}
                   <Path 
                     d={`M0,0 L${TANK_WIDTH},0 L${TANK_WIDTH},${TANK_HEIGHT} L0,${TANK_HEIGHT} Z`} 
                     fill="#F8FAFC" 
                   />
                   
                   {/* АНИМИРОВАННАЯ ВОДА (Reanimated) */}
                   <AnimatedPath 
                     animatedProps={animatedProps} 
                     fill="url(#waterGradient)" 
                   />
                 </Svg>
                 
                 {/* Маркеры */}
                 <View style={styles.innerMarkers}>
                   {[0, 500, 1000, 1500, 2000].map((ml) => {
                     // Не рисуем маркеры, которые выше цели
                     if(ml > waterGoal) return null;
                     const topPos = TANK_HEIGHT - (ml / waterGoal) * TANK_HEIGHT;
                     return (
                       <View key={ml} style={[styles.innerMarker, { top: topPos }]}>
                         <View style={styles.innerMarkerLine} />
                         <Text style={styles.innerMarkerText}>{ml}</Text>
                       </View>
                     );
                   })}
                 </View>

                {/* Текст поверх */}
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

             {/* Кнопки */}
             <View style={styles.buttonsRow}>
               <TouchableOpacity 
                 style={styles.waterAddButton} 
                 onPress={() => {
                   const newValue = Math.min(waterGoal, waterIntake + 250);
                   onWaterChange(newValue);
                 }} 
                 activeOpacity={0.7}
               >
                 <View style={styles.waterAddContent}>
                   <Text style={styles.waterAddText}>+250</Text>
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
        </AnimatedView>
      </View>
    </Modal>
  );
};

// Стили остались почти такими же, немного почистил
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
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20 },
      android: { elevation: 10 },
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
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, flex: 1, textAlign: 'center' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  body: { padding: 16 },
  instruction: { alignItems: 'center', marginBottom: 12, backgroundColor: '#FFF7ED', padding: 8, borderRadius: 12 },
  instructionText: { fontSize: 13, fontWeight: '700', color: COLORS.text, opacity: 0.7 },
  tankRow: { alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  tankWrap: { borderRadius: 28, overflow: 'hidden', borderWidth: 2, borderColor: COLORS.border, backgroundColor: '#F8FAFC', position: 'relative' },
  svg: { position: 'absolute', top: 0, left: 0 },
  overlayText: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, paddingVertical: 28, paddingHorizontal: 18, justifyContent: 'space-between', pointerEvents: 'none' },
  topBlock: { alignItems: 'center' },
  smallLabel: { fontSize: 12, color: COLORS.text, fontWeight: '800', textTransform: 'uppercase' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 6 },
  bigValue: { fontSize: 56, fontWeight: '900', color: COLORS.text, marginRight: 8 },
  unit: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  centerBlock: { alignItems: 'center', justifyContent: 'center' },
  percentBadge: { backgroundColor: '#FFFFFF', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 22, elevation: 6, shadowOpacity: 0.1 },
  percentText: { fontSize: 40, fontWeight: '900', color: COLORS.text },
  bottomBlock: { alignItems: 'center' },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.3)', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 18 },
  goalValue: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  buttonsRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 4 },
  waterAddButton: { width: '25%', borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', marginRight: 12 },
  waterAddContent: { paddingVertical: 14, alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  waterAddText: { fontSize: 18, fontWeight: '800', color: '#111214' },
  buttonSpacer: { width: 0 },
  saveButton: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  saveGradient: { paddingVertical: 14, alignItems: 'center', minHeight: 50 },
  saveText: { fontSize: 17, fontWeight: '800', color: '#FFF' },
  innerMarkers: { position: 'absolute', left: 8, top: 0, bottom: 0, justifyContent: 'space-between', pointerEvents: 'none' },
  innerMarker: { position: 'absolute', left: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  innerMarkerLine: { width: 12, height: 1, backgroundColor: COLORS.border },
  innerMarkerText: { fontSize: 11, fontWeight: '600', color: COLORS.text, opacity: 0.5 },
});

export default React.memo(WaterModal);