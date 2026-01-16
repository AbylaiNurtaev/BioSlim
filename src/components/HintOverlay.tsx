import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, ChevronRight } from 'lucide-react-native';
import { COLORS } from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface HintConfig {
  id: string;
  targetRef?: React.RefObject<View>;
  position?: { x: number; y: number; width: number; height: number };
  title: string;
  description: string;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  arrowPosition?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  offset?: { x: number; y: number };
  onNext?: () => void;
  onSkip?: () => void;
  showSkip?: boolean;
  showNext?: boolean;
}

interface HintOverlayProps {
  visible: boolean;
  hint: HintConfig | null;
  onClose: () => void;
  onNext?: () => void;
  onSkip?: () => void;
  totalHints?: number;
  currentHintIndex?: number;
}

const HintOverlay: React.FC<HintOverlayProps> = ({
  visible,
  hint,
  onClose,
  onNext,
  onSkip,
  totalHints = 0,
  currentHintIndex = 0,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const [hintPosition, setHintPosition] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (visible && hint) {
      // Анимация появления
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();

      // Получаем позицию элемента
      if (hint.targetRef?.current) {
        hint.targetRef.current.measure((x, y, width, height, pageX, pageY) => {
          setHintPosition({
            x: pageX,
            y: pageY,
            width,
            height,
          });
        });
      } else if (hint.position) {
        setHintPosition(hint.position);
      }
    } else {
      // Анимация исчезновения
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, hint]);

  if (!visible || !hint || !hintPosition) {
    return null;
  }

  const placement = hint.placement || 'bottom';
  const arrowPosition = hint.arrowPosition || placement;
  const offset = hint.offset || { x: 0, y: 0 };

  // Вычисляем позицию подсказки
  let tooltipX = hintPosition.x + hintPosition.width / 2;
  let tooltipY = hintPosition.y;

  const TOOLTIP_WIDTH = Math.min(SCREEN_WIDTH - 40, 320);
  const TOOLTIP_PADDING = 16;
  const ARROW_SIZE = 12;

  switch (placement) {
    case 'top':
      tooltipY = hintPosition.y - 20;
      break;
    case 'bottom':
      tooltipY = hintPosition.y + hintPosition.height + 20;
      break;
    case 'left':
      tooltipX = hintPosition.x - TOOLTIP_WIDTH / 2 - 20;
      tooltipY = hintPosition.y + hintPosition.height / 2;
      break;
    case 'right':
      tooltipX = hintPosition.x + hintPosition.width + TOOLTIP_WIDTH / 2 + 20;
      tooltipY = hintPosition.y + hintPosition.height / 2;
      break;
    case 'center':
      tooltipX = SCREEN_WIDTH / 2;
      tooltipY = SCREEN_HEIGHT / 2;
      break;
  }

  tooltipX += offset.x;
  tooltipY += offset.y;

  // Ограничиваем позицию в пределах экрана
  tooltipX = Math.max(TOOLTIP_WIDTH / 2 + 20, Math.min(SCREEN_WIDTH - TOOLTIP_WIDTH / 2 - 20, tooltipX));
  tooltipY = Math.max(100, Math.min(SCREEN_HEIGHT - 200, tooltipY));

  // Вычисляем позицию стрелки
  let arrowX = hintPosition.x + hintPosition.width / 2 - tooltipX;
  arrowX = Math.max(-TOOLTIP_WIDTH / 2 + 20, Math.min(TOOLTIP_WIDTH / 2 - 20, arrowX));

  const showSkip = hint.showSkip !== false;
  const showNext = hint.showNext !== false && (onNext || hint.onNext);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Затемненный фон */}
        <Animated.View
          style={[
            styles.overlay,
            {
              opacity: fadeAnim,
            },
          ]}
        />

        {/* Подсказка */}
        <Animated.View
          style={[
            styles.tooltipContainer,
            {
              left: tooltipX - TOOLTIP_WIDTH / 2,
              top: tooltipY,
              width: TOOLTIP_WIDTH,
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Стрелка */}
          {arrowPosition !== 'center' && (
            <View
              style={[
                styles.arrow,
                arrowPosition === 'top' && {
                  bottom: -ARROW_SIZE,
                  left: arrowX + TOOLTIP_WIDTH / 2 - ARROW_SIZE,
                  width: 0,
                  height: 0,
                  borderTopWidth: ARROW_SIZE,
                  borderTopColor: '#FFFFFF',
                  borderLeftWidth: ARROW_SIZE,
                  borderLeftColor: 'transparent',
                  borderRightWidth: ARROW_SIZE,
                  borderRightColor: 'transparent',
                },
                arrowPosition === 'bottom' && {
                  top: -ARROW_SIZE,
                  left: arrowX + TOOLTIP_WIDTH / 2 - ARROW_SIZE,
                  width: 0,
                  height: 0,
                  borderBottomWidth: ARROW_SIZE,
                  borderBottomColor: '#FFFFFF',
                  borderLeftWidth: ARROW_SIZE,
                  borderLeftColor: 'transparent',
                  borderRightWidth: ARROW_SIZE,
                  borderRightColor: 'transparent',
                },
                arrowPosition === 'left' && {
                  right: -ARROW_SIZE,
                  top: '50%',
                  marginTop: -ARROW_SIZE,
                  width: 0,
                  height: 0,
                  borderLeftWidth: ARROW_SIZE,
                  borderLeftColor: '#FFFFFF',
                  borderTopWidth: ARROW_SIZE,
                  borderTopColor: 'transparent',
                  borderBottomWidth: ARROW_SIZE,
                  borderBottomColor: 'transparent',
                },
                arrowPosition === 'right' && {
                  left: -ARROW_SIZE,
                  top: '50%',
                  marginTop: -ARROW_SIZE,
                  width: 0,
                  height: 0,
                  borderRightWidth: ARROW_SIZE,
                  borderRightColor: '#FFFFFF',
                  borderTopWidth: ARROW_SIZE,
                  borderTopColor: 'transparent',
                  borderBottomWidth: ARROW_SIZE,
                  borderBottomColor: 'transparent',
                },
              ]}
            />
          )}

          {/* Заголовок и описание */}
          <View style={styles.tooltipContent}>
            <Text style={styles.tooltipTitle}>{hint.title}</Text>
            <Text style={styles.tooltipDescription}>{hint.description}</Text>
          </View>

          {/* Кнопки */}
          <View style={styles.tooltipActions}>
            {showSkip && (
              <TouchableOpacity
                style={styles.skipButton}
                onPress={() => {
                  if (hint.onSkip) {
                    hint.onSkip();
                  } else if (onSkip) {
                    onSkip();
                  } else {
                    onClose();
                  }
                }}
              >
                <Text style={styles.skipButtonText}>
                  {t('hints.skip')}
                </Text>
              </TouchableOpacity>
            )}
            {showNext && (
              <TouchableOpacity
                style={styles.nextButton}
                onPress={() => {
                  if (hint.onNext) {
                    hint.onNext();
                  } else if (onNext) {
                    onNext();
                  } else {
                    onClose();
                  }
                }}
              >
                <Text style={styles.nextButtonText}>
                  {totalHints > 1 && currentHintIndex < totalHints - 1
                    ? t('hints.next')
                    : t('hints.gotIt')}
                </Text>
                {totalHints > 1 && currentHintIndex < totalHints - 1 && (
                  <ChevronRight size={16} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Индикатор прогресса */}
          {totalHints > 1 && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${((currentHintIndex + 1) / totalHints) * 100}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {currentHintIndex + 1} / {totalHints}
              </Text>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  tooltipContainer: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 1000,
  },
  arrow: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
  },
  tooltipContent: {
    padding: 20,
    paddingBottom: 16,
  },
  tooltipTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  tooltipDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6B7280',
  },
  tooltipActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  skipButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  skipButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 6,
  },
  nextButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default HintOverlay;
