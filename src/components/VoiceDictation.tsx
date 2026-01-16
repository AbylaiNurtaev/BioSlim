import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

// Динамический импорт Voice с проверкой доступности
let Voice: any = null;
try {
  const voiceModule = require('react-native-voice');
  Voice = voiceModule.default || voiceModule;
} catch (error) {
  console.warn('Voice module not available:', error);
}

interface VoiceDictationProps {
  visible: boolean;
  onClose: () => void;
  onSave: (text: string) => void;
}

const VoiceDictation: React.FC<VoiceDictationProps> = ({ visible, onClose, onSave }) => {
  const { t, language } = useLanguage();
  const [isRecording, setIsRecording] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [partialText, setPartialText] = useState('');
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoSaveRef = useRef<boolean>(false);
  const lastResultRef = useRef<string>(''); // Для предотвращения дублирования
  const currentLanguageRef = useRef<string>(''); // Для отслеживания текущего языка
  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const dotsAnim = useRef([
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3),
  ]).current;

  useEffect(() => {
    if (!Voice) {
      if (visible) {
        Alert.alert(
          'Требуется пересборка',
          'Для работы диктовки необходимо пересобрать приложение с нативными модулями.\n\nВыполните:\nnpx expo prebuild\nnpx expo run:ios\nили\nnpx expo run:android',
          [{ text: 'OK', onPress: onClose }]
        );
      }
      return;
    }

    if (visible) {
      // Инициализация обработчиков Voice
      Voice.onSpeechStart = onSpeechStart;
      Voice.onSpeechRecognized = onSpeechRecognized;
      Voice.onSpeechEnd = onSpeechEnd;
      Voice.onSpeechError = onSpeechError;
      Voice.onSpeechResults = onSpeechResults;
      Voice.onSpeechPartialResults = onSpeechPartialResults;
      Voice.onSpeechVolumeChanged = onSpeechVolumeChanged;
      
      autoSaveRef.current = false;
      lastResultRef.current = ''; // Сбрасываем при открытии модального окна
      
      // Определяем язык приложения
      const langMap: { [key: string]: string } = {
        ru: 'ru-RU',
        en: 'en-US',
        kz: 'kk-KZ',
      };
      currentLanguageRef.current = langMap[language] || 'ru-RU';
    } else {
      stopRecording();
      setTranscribedText('');
      setPartialText('');
      autoSaveRef.current = false;
      lastResultRef.current = '';
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    }

    return () => {
      if (Voice) {
        Voice.removeAllListeners();
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, [visible, language]);

  useEffect(() => {
    if (isRecording) {
      // Более динамичная анимация пульсации оранжевого круга
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.95,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Более динамичная анимация точек с разными скоростями
      const animateDots = () => {
        dotsAnim.forEach((dot, index) => {
          const delay = index * 100;
          const duration = 300 + (index % 3) * 100;
          Animated.loop(
            Animated.sequence([
              Animated.delay(delay),
              Animated.timing(dot, {
                toValue: 1,
                duration: duration,
                useNativeDriver: true,
              }),
              Animated.timing(dot, {
                toValue: 0.2,
                duration: duration,
                useNativeDriver: true,
              }),
              Animated.timing(dot, {
                toValue: 0.8,
                duration: duration * 0.5,
                useNativeDriver: true,
              }),
              Animated.timing(dot, {
                toValue: 0.4,
                duration: duration * 0.5,
                useNativeDriver: true,
              }),
            ])
          ).start();
        });
      };
      animateDots();
      
      // Запускаем таймер тишины
      startSilenceTimer();
    } else {
      pulseAnim.setValue(1);
      dotsAnim.forEach((dot) => dot.setValue(0.3));
      stopSilenceTimer();
    }
  }, [isRecording]);

  const onSpeechStart = () => {
    setIsRecording(true);
    setTranscribedText('');
    setPartialText('');
    lastResultRef.current = ''; // Сбрасываем при начале новой записи
  };

  const onSpeechRecognized = () => {
    // Речь распознана
  };

  const onSpeechEnd = () => {
    setIsRecording(false);
    // Автоматически сохраняем, если есть текст
    const finalText = (transcribedText || partialText || '').trim();
    // Используем только transcribedText, если он есть, иначе partialText
    // Это предотвращает дублирование
    const textToSave = transcribedText.trim() || partialText.trim();
    if (textToSave && !autoSaveRef.current && textToSave !== lastResultRef.current) {
      lastResultRef.current = textToSave;
      autoSaveRef.current = true;
      setTimeout(() => {
        onSave(textToSave);
        onClose();
      }, 500);
    }
  };

  const onSpeechError = (e: any) => {
    console.error('Speech recognition error:', e);
    setIsRecording(false);
    stopSilenceTimer();
    
    // Игнорируем некоторые ошибки
    if (e.error?.code === '7' || e.error?.code === '6') {
      // No match или Speech timeout - это нормально
      const textToSave = (transcribedText || partialText || '').trim();
      if (textToSave && !autoSaveRef.current && textToSave !== lastResultRef.current) {
        lastResultRef.current = textToSave;
        autoSaveRef.current = true;
        setTimeout(() => {
          onSave(textToSave);
          onClose();
        }, 500);
      } else {
        // Если нет текста, просто закрываем без сохранения
        onClose();
      }
    } else {
      // Для других ошибок показываем алерт, но не закрываем модалку
      // чтобы пользователь мог попробовать снова
      Alert.alert(
        t('voiceDictation.error') as string,
        e.error?.message || t('voiceDictation.transcribeError') as string
      );
    }
  };

  const onSpeechResults = (e: any) => {
    if (e.value && e.value.length > 0) {
      const newText = e.value[0].trim();
      // Предотвращаем дублирование: проверяем, не является ли это тем же текстом
      if (newText && newText !== lastResultRef.current) {
        lastResultRef.current = newText;
        setTranscribedText(newText);
        setPartialText('');
        // Сбрасываем таймер тишины при получении текста
        resetSilenceTimer();
      }
    }
  };

  const onSpeechPartialResults = (e: any) => {
    if (e.value && e.value.length > 0) {
      const partial = e.value[0].trim();
      // Устанавливаем частичный текст только если он отличается от финального результата
      if (partial && partial !== lastResultRef.current) {
        setPartialText(partial);
        // Сбрасываем таймер тишины при получении частичного текста
        resetSilenceTimer();
      }
    }
  };

  const onSpeechVolumeChanged = (e: any) => {
    // Можно использовать для визуализации уровня звука
    if (e.value !== undefined) {
      resetSilenceTimer();
    }
  };

  const startSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
    }
    // Останавливаем запись после 3 секунд тишины
    silenceTimerRef.current = setTimeout(() => {
      if (isRecording) {
        stopRecording();
      }
    }, 3000);
  };

  const resetSilenceTimer = () => {
    startSilenceTimer();
  };

  const stopSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const startRecording = async () => {
    if (!Voice) {
      Alert.alert(
        'Модуль недоступен',
        'Для работы диктовки необходимо пересобрать приложение:\nnpx expo prebuild\nnpx expo run:ios'
      );
      return;
    }

    try {
      // Сбрасываем состояние перед началом новой записи
      setIsRecording(false);
      setTranscribedText('');
      setPartialText('');
      autoSaveRef.current = false;
      lastResultRef.current = ''; // Сбрасываем при начале записи
      stopSilenceTimer();
      
      // Настройка языка на основе текущего языка приложения
      const langMap: { [key: string]: string } = {
        ru: 'ru-RU',
        en: 'en-US',
        kz: 'kk-KZ',
      };
      const lang = langMap[language] || 'ru-RU';
      currentLanguageRef.current = lang;
      
      // Останавливаем и отменяем предыдущую запись, если она была активна
      try {
        await Voice.stop();
      } catch (e) {
        // Игнорируем ошибки при остановке
      }
      
      try {
        await Voice.cancel();
      } catch (e) {
        // Игнорируем ошибки при отмене
      }
      
      // Небольшая задержка перед началом новой записи для корректной инициализации
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Устанавливаем язык и начинаем запись
      await Voice.start(lang);
    } catch (error: any) {
      console.error('Failed to start recognition:', error);
      setIsRecording(false);
      Alert.alert(
        t('voiceDictation.error') as string,
        error?.message || t('voiceDictation.recordError') as string
      );
    }
  };

  const stopRecording = async () => {
    if (!Voice) return;
    
    try {
      // Останавливаем запись
      await Voice.stop();
      // Отменяем распознавание для полной очистки состояния
      try {
        await Voice.cancel();
      } catch (e) {
        // Игнорируем ошибки при отмене
      }
      setIsRecording(false);
      stopSilenceTimer();
    } catch (error: any) {
      console.error('Failed to stop recognition:', error);
      // В любом случае сбрасываем состояние
      setIsRecording(false);
      stopSilenceTimer();
    }
  };

  const handleSave = async () => {
    // Останавливаем запись, если она активна
    if (isRecording) {
      await stopRecording();
      // Даем немного времени для получения финального результата
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    // Используем только transcribedText, если он есть, иначе partialText
    // Это предотвращает дублирование
    const textToSave = (transcribedText || partialText || '').trim();
    if (textToSave && textToSave !== lastResultRef.current) {
      lastResultRef.current = textToSave;
      autoSaveRef.current = true;
      onSave(textToSave);
      onClose();
    } else if (textToSave) {
      // Если текст уже был сохранен, просто закрываем
      onClose();
    }
  };

  const handleCancel = () => {
    stopRecording();
    setTranscribedText('');
    setPartialText('');
    autoSaveRef.current = false;
    onClose();
  };

  const handleRecordButtonPress = async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      // Убеждаемся, что предыдущая запись полностью остановлена
      if (isRecording) {
        await stopRecording();
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      await startRecording();
    }
  };

  // Отображаем текст без дублирования: используем transcribedText, если он есть, иначе partialText
  const displayText = transcribedText || partialText || '';
  const hasText = displayText.trim().length > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={styles.container}>
        <View style={styles.content}>
          {/* Кнопка закрытия */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleCancel}
            activeOpacity={0.7}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>

          {/* Оранжевый круг с точками */}
          <TouchableOpacity
            style={styles.recordButtonContainer}
            onPress={handleRecordButtonPress}
            activeOpacity={0.9}
          >
            <Animated.View
              style={[
                styles.recordCircle,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <LinearGradient
                colors={['#F97316', '#EA580C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.recordCircleGradient}
              >
                {isRecording ? (
                  <View style={styles.dotsContainer}>
                    {dotsAnim.map((anim, index) => (
                      <Animated.View
                        key={index}
                        style={[
                          styles.dot,
                          {
                            opacity: anim,
                          },
                        ]}
                      />
                    ))}
                  </View>
                ) : (
                  <View style={styles.dotsContainer}>
                    {[0, 1, 2, 3, 4].map((index) => (
                      <View key={index} style={[styles.dot, { opacity: 0.3 }]} />
                    ))}
                  </View>
                )}
              </LinearGradient>
            </Animated.View>
          </TouchableOpacity>

          {/* Индикатор записи */}
          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingText}>
                {t('voiceDictation.recording')}
              </Text>
            </View>
          )}

          {/* Транскрибированный текст снизу темным текстом */}
          {hasText ? (
            <View style={styles.textContainer}>
              <Text style={styles.transcribedText}>{displayText}</Text>
            </View>
          ) : !isRecording ? (
            <View style={styles.placeholderContainer}>
              <Text style={styles.placeholderText}>
                {t('voiceDictation.placeholder')}
              </Text>
            </View>
          ) : null}

          {/* Кнопки действий */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>
                {t('voiceDictation.cancel')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveButton,
                !hasText && styles.saveButtonDisabled,
              ]}
              onPress={handleSave}
              activeOpacity={0.7}
              disabled={!hasText}
            >
              {!hasText ? (
                <View style={styles.saveButtonGradient}>
                  <Text style={styles.saveButtonTextDisabled}>
                    {t('voiceDictation.save')}
                  </Text>
                </View>
              ) : (
                <LinearGradient
                  colors={['#F97316', '#EA580C']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.saveButtonGradient}
                >
                  <Text style={styles.saveButtonText}>
                    {t('voiceDictation.save')}
                  </Text>
                </LinearGradient>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 24,
    color: '#000000',
    fontWeight: '300',
  },
  recordButtonContainer: {
    marginTop: 20,
    marginBottom: 24,
  },
  recordCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordCircleGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 4,
    height: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 24,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F97316',
  },
  recordingText: {
    fontSize: 14,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  textContainer: {
    width: '100%',
    minHeight: 60,
    marginTop: 16,
    marginBottom: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  transcribedText: {
    fontSize: 16,
    color: '#1F2937',
    lineHeight: 24,
    textAlign: 'left',
    fontWeight: '400',
  },
  placeholderContainer: {
    width: '100%',
    minHeight: 60,
    marginBottom: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 16,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  actionsContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  saveButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButtonTextDisabled: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9CA3AF',
  },
});

export default VoiceDictation;

