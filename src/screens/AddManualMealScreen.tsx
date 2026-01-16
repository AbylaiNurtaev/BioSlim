import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  Alert, 
  ScrollView, 
  Animated, 
  KeyboardAvoidingView, 
  Platform,
  Image,
  Dimensions
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { apiService, MealType } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { getMealTypeByTime, isValidMealType } from '../utils/mealType';
import { useLanguage } from '../context/LanguageContext';

// Динамический импорт Voice с проверкой доступности
let Voice: any = null;
try {
  const voiceModule = require('react-native-voice');
  Voice = voiceModule.default || voiceModule;
} catch (error) {
  console.warn('Voice module not available:', error);
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// State machine для voice recording
type VoiceState = 'idle' | 'recording' | 'processing' | 'success' | 'error';

// Примеры для диктовки
const VOICE_EXAMPLES = {
  ru: [
    'Яичница из 3 яиц с помидором и сыром',
    'Куриная грудка 200 грамм с рисом',
    'Греческий салат с оливковым маслом',
    'Овсянка на молоке с бананом',
  ],
  en: [
    'Scrambled eggs with 3 eggs, tomato and cheese',
    'Chicken breast 200 grams with rice',
    'Greek salad with olive oil',
    'Oatmeal with milk and banana',
  ],
  kz: [
    '3 жұмыртқадан жасалған қуырылған жұмыртқа помидор мен ірімшікпен',
    '200 грамм тауық еті күрішпен',
    'Грек салаты зәйтүн майымен',
    'Сүтпен және бананмен жарма',
  ],
};

const AddManualMealScreen = ({ navigation, route }: any) => {
  const { authToken, userProfile } = useOnboarding();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  
  const [isInsetsReady, setIsInsetsReady] = useState(Platform.OS !== 'android');
  const prevInsets = useRef({ top: 0, bottom: 0 });
  
  useEffect(() => {
    if (Platform.OS === 'android') {
      const hasChanged = insets.top !== prevInsets.current.top || insets.bottom !== prevInsets.current.bottom;
      
      if (hasChanged) {
        prevInsets.current = { top: insets.top, bottom: insets.bottom };
        const timer = setTimeout(() => {
          setIsInsetsReady(true);
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [insets.top, insets.bottom]);

  const [description, setDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcribedText, setTranscribedText] = useState('');
  const [partialText, setPartialText] = useState('');
  const [inputMode, setInputMode] = useState<'voice' | 'manual' | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(0);
  
  const routeMealType = route?.params?.mealType;
  const mealType: MealType = isValidMealType(routeMealType) ? routeMealType : getMealTypeByTime();
  
  const getLocalDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const selectedDate = route?.params?.date || getLocalDateString();
  
  const gender = userProfile?.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  const buttonGradientColors = isMale 
    ? ['#F97316', '#EA580C'] as const
    : ['#EC4899', '#DB2777'] as const;
  
  // Waveform анимация (8 баров)
  const waveformBars = useRef(
    Array.from({ length: 8 }, () => new Animated.Value(0.2))
  ).current;
  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  
  const lastResultRef = useRef<string>('');
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentLanguageRef = useRef<string>('');
  const inputHeightRef = useRef(140);

  // Waveform анимация
  useEffect(() => {
    if (voiceState === 'recording') {
      waveformBars.forEach((bar, index) => {
        const delay = index * 80;
        const minHeight = 0.2;
        const maxHeight = 0.3 + (Math.random() * 0.7);
        
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(bar, {
              toValue: maxHeight,
              duration: 200 + Math.random() * 200,
              useNativeDriver: false, // false, так как используется для height
            }),
            Animated.timing(bar, {
              toValue: minHeight,
              duration: 200 + Math.random() * 200,
              useNativeDriver: false, // false, так как используется для height
            }),
          ])
        ).start();
      });

      // Пульсация кнопки
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
      waveformBars.forEach((bar) => {
        bar.stopAnimation();
        bar.setValue(0.2);
      });
    }
  }, [voiceState]);

  // Анимация появления текста
  useEffect(() => {
    const hasText = (description || transcribedText || partialText || '').trim().length > 0;
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: hasText ? 1 : 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: hasText ? 1 : 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [description, transcribedText, partialText]);

  // Инициализация Voice
  useEffect(() => {
    if (!Voice) return;

    Voice.onSpeechStart = onSpeechStart;
    Voice.onSpeechRecognized = onSpeechRecognized;
    Voice.onSpeechEnd = onSpeechEnd;
    Voice.onSpeechError = onSpeechError;
    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechPartialResults = onSpeechPartialResults;
    Voice.onSpeechVolumeChanged = onSpeechVolumeChanged;

    const langMap: { [key: string]: string } = {
      ru: 'ru-RU',
      en: 'en-US',
      kz: 'kk-KZ',
    };
    currentLanguageRef.current = langMap[language] || 'ru-RU';

    return () => {
      if (Voice) {
        Voice.removeAllListeners();
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, [language]);

  const onSpeechStart = () => {
    setVoiceState('recording');
    setTranscribedText('');
    setPartialText('');
    lastResultRef.current = '';
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const onSpeechRecognized = () => {};

  const onSpeechEnd = () => {
    setVoiceState('processing');
    const textToSave = (transcribedText || partialText || '').trim();
    if (textToSave && textToSave !== lastResultRef.current) {
      lastResultRef.current = textToSave;
      setDescription(textToSave);
      setVoiceState('success');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Auto-переход к редактированию через 500ms
      setTimeout(() => {
        setIsEditing(true);
      }, 500);
    } else {
      setVoiceState('idle');
    }
  };

  const onSpeechError = (e: any) => {
    if (inputMode !== 'voice') return;
    
    const ignoredCodes = ['7', '6', '5', 'recognition_fail'];
    if (ignoredCodes.includes(String(e.error?.code)) || e.error?.code === 'recognition_fail') {
      const textToSave = (transcribedText || partialText || '').trim();
      if (textToSave && textToSave !== lastResultRef.current) {
        lastResultRef.current = textToSave;
        setDescription(textToSave);
        setVoiceState('success');
        setIsEditing(true);
      } else {
        setVoiceState('idle');
      }
      return;
    }
    
    setVoiceState('error');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    console.error('Speech recognition error:', e);
  };

  const onSpeechResults = (e: any) => {
    // Игнорируем результаты, если не в режиме голосового ввода или запись остановлена
    if (inputMode !== 'voice' || voiceState !== 'recording') {
      return;
    }
    
    if (e.value && e.value.length > 0) {
      const newText = e.value[0].trim();
      if (newText && newText !== lastResultRef.current) {
        lastResultRef.current = newText;
        setTranscribedText(newText);
        setPartialText('');
        resetSilenceTimer();
      }
    }
  };

  const onSpeechPartialResults = (e: any) => {
    // Игнорируем частичные результаты, если не в режиме голосового ввода или запись остановлена
    if (inputMode !== 'voice' || voiceState !== 'recording') {
      return;
    }
    
    if (e.value && e.value.length > 0) {
      const partial = e.value[0].trim();
      if (partial && partial !== lastResultRef.current) {
        setPartialText(partial);
        resetSilenceTimer();
      }
    }
  };

  const onSpeechVolumeChanged = (e: any) => {
    if (e.value !== undefined) {
      setVolumeLevel(Math.min(e.value / 100, 1));
      resetSilenceTimer();
    }
  };

  const startSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
    }
    silenceTimerRef.current = setTimeout(() => {
      if (voiceState === 'recording') {
        stopRecording();
      }
    }, 4000);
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
      lastResultRef.current = '';
      setInputMode('voice');
      setVoiceState('recording');
      
      try {
        await Voice.stop();
        await Voice.cancel();
      } catch (e) {}
      
      await Voice.start(currentLanguageRef.current);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error: any) {
      console.error('Failed to start recognition:', error);
      setVoiceState('error');
      Alert.alert(
        t('voiceDictation.error') as string,
        error?.message || t('voiceDictation.recordError') as string
      );
    }
  };

  const stopRecording = async () => {
    if (!Voice) return;
    
    try {
      await Voice.stop();
      setVoiceState('processing');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error: any) {
      console.error('Failed to stop recognition:', error);
      setVoiceState('idle');
    }
  };

  const handleRecordButtonPress = async () => {
    if (voiceState === 'recording') {
      await stopRecording();
    } else {
      await startRecording();
    }
  };

  const handleManualInput = async () => {
    if (voiceState === 'recording') {
      await stopRecording();
    }
    
    if (Voice) {
      try {
        await Voice.cancel();
        await Voice.stop();
      } catch (e) {}
    }
    
    setInputMode('manual');
    setVoiceState('idle');
    setTranscribedText('');
    setPartialText('');
    stopSilenceTimer();
  };

  const handleAnalyze = async () => {
    const finalText = description.trim();
    
    if (!finalText) {
      Alert.alert(t('foodAnalysis.error') as string, t('addManualMeal.errorDescription') as string);
      return;
    }

    if (!authToken) {
      Alert.alert(t('foodAnalysis.error') as string, t('addManualMeal.errorLogin') as string);
      return;
    }

    setIsAnalyzing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await apiService.analyzeFoodText(authToken, finalText, language);
      
      setIsAnalyzing(false);

      if (result.success && result.data) {
        const foodData = (result.data as any)?.data || result.data;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        navigation.navigate('FoodAnalysis', {
          analysisData: foodData,
          imageUri: null,
          mealType: mealType,
          date: selectedDate,
        });
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert(
          t('foodAnalysis.error') as string,
          result.error || (t('addManualMeal.errorAnalyze') as string)
        );
      }
    } catch (error: any) {
      setIsAnalyzing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t('foodAnalysis.error') as string, t('foodAnalysis.analysisError') as string);
      console.error('Text analysis error:', error);
    }
  };

  const handleExamplePress = (example: string) => {
    const cleanText = example.replace(/[^\p{L}\p{N}\s-]/gu, '').trim();
    setDescription(cleanText);
    setInputMode('manual');
    setIsEditing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const displayText = description || transcribedText || partialText || '';
  const hasText = displayText.trim().length > 0;
  const isRecording = voiceState === 'recording';
  const isProcessing = voiceState === 'processing';

  // Загрузка иконок
  let microphoneIcon, pencilIcon;
  try {
    microphoneIcon = require('../../assets/icons/microphone.webp');
  } catch {
    try {
      microphoneIcon = require('../../assets/icons/microphone.png');
    } catch {
      microphoneIcon = null;
    }
  }
  try {
    pencilIcon = require('../../assets/icons/pencil.webp');
  } catch {
    try {
      pencilIcon = require('../../assets/icons/pencil.png');
    } catch {
      pencilIcon = null;
    }
  }

  const examples = VOICE_EXAMPLES[language as keyof typeof VOICE_EXAMPLES] || VOICE_EXAMPLES.ru;

  if (Platform.OS === 'android' && !isInsetsReady) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }} />
      </SafeAreaView>
    );
  }

  const bottomInset = Platform.OS === 'android' ? Math.max(insets.bottom, 24) : insets.bottom;
  const slideY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + 24 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.backButtonContainer}>
            <BackButton onPress={() => navigation.goBack()} />
          </View>
          
          <View style={styles.content}>
            {/* Заголовок */}
            <View style={styles.header}>
              <Text style={styles.title}>
                {isAnalyzing ? t('addManualMeal.analyzing') : t('addManualMeal.title')}
              </Text>
              <Text style={styles.subtitle}>
                {isAnalyzing 
                  ? t('addManualMeal.analyzingSubtitle') 
                  : isRecording
                  ? t('voiceDictation.recording')
                  : inputMode === 'manual'
                  ? t('addManualMeal.subtitleManual') || 'Введите описание блюда'
                  : t('addManualMeal.subtitle')}
              </Text>
            </View>

            {/* Выбор режима */}
            {inputMode === null && (
              <View style={styles.modeSelection}>
                {/* Voice CTA - Primary */}
                  <TouchableOpacity
                  style={styles.primaryCTA}
                  onPress={handleRecordButtonPress}
                  activeOpacity={0.9}
                    disabled={isAnalyzing}
                >
                  <LinearGradient
                    colors={buttonGradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryCTAGradient}
                  >
                    {microphoneIcon ? (
                      <Image source={microphoneIcon} style={styles.primaryCTAIcon} resizeMode="contain" />
                    ) : (
                      <Text style={styles.primaryCTAIconFallback}>🎤</Text>
                    )}
                    <Text style={styles.primaryCTAText}>
                      {t('addManualMeal.voiceMode') || 'Диктовка'}
                    </Text>
                    <Text style={styles.primaryCTASubtext}>
                      {t('addManualMeal.voiceModeDesc') || 'Опишите блюдо голосом'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                {/* Примеры для голосового ввода */}
                <View style={styles.examplesCard}>
                  <Text style={styles.examplesTitle}>
                    {t('addManualMeal.examplesTitle') || 'Примеры:'}
                  </Text>
                  <View style={styles.examplesList}>
                    {examples.slice(0, 3).map((example, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.exampleChip}
                        onPress={() => handleExamplePress(example)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.exampleText}>{example}</Text>
                  </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Manual Input - Secondary */}
                <TouchableOpacity
                  style={styles.secondaryCTA}
                  onPress={handleManualInput}
                  activeOpacity={0.8}
                  disabled={isAnalyzing}
                >
                  <View style={styles.secondaryCTAContent}>
                    {pencilIcon ? (
                      <Image source={pencilIcon} style={styles.secondaryCTAIcon} resizeMode="contain" />
                    ) : (
                      <Text style={styles.secondaryCTAIconFallback}>✏️</Text>
                    )}
                    <Text style={styles.secondaryCTAText}>
                      {t('addManualMeal.manualMode') || 'Ручной ввод'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {/* Voice Recording Mode */}
            {inputMode === 'voice' && (
              <View style={styles.voiceModeContainer}>
                {/* Большая CTA кнопка */}
                <TouchableOpacity
                  style={styles.recordButtonContainer}
                  onPress={handleRecordButtonPress}
                  activeOpacity={0.9}
                  disabled={isAnalyzing || isProcessing}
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
                      colors={isRecording ? buttonGradientColors : ['#E5E7EB', '#D1D5DB']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.recordCircleGradient}
                    >
                      {isRecording ? (
                        <View style={styles.waveformContainer}>
                          {waveformBars.map((bar, index) => {
                            const barHeight = bar.interpolate({
                              inputRange: [0, 1],
                              outputRange: [8, 32],
                            });
                            return (
                              <Animated.View
                                key={index}
                                style={[
                                  styles.waveformBar,
                                  {
                                    height: barHeight,
                                    opacity: bar.interpolate({
                                      inputRange: [0, 1],
                                      outputRange: [0.4, 1],
                                    }),
                                  },
                                ]}
                              />
                            );
                          })}
                        </View>
                      ) : isProcessing ? (
                        <View style={styles.processingContainer}>
                          <View style={styles.processingDot} />
                        </View>
                      ) : microphoneIcon ? (
                        <Image source={microphoneIcon} style={styles.recordIcon} resizeMode="contain" />
                      ) : (
                        <Text style={styles.recordIconFallback}>🎤</Text>
                      )}
                    </LinearGradient>
                  </Animated.View>

                  <Text style={styles.recordButtonText}>
                    {isRecording 
                      ? t('voiceDictation.recording') || 'Идёт запись...'
                      : isProcessing
                      ? t('voiceDictation.transcribing') || 'Распознавание...'
                      : hasText 
                      ? t('addManualMeal.tapToRecordAgain') || 'Записать снова'
                      : t('addManualMeal.tapToRecord') || 'Нажмите для записи'}
                  </Text>
                </TouchableOpacity>

                {/* Транскрибированный текст - Editable */}
                {hasText && (
                  <Animated.View 
                    style={[
                      styles.transcribedCard,
                      {
                        opacity: fadeAnim,
                        transform: [{ translateY: slideY }],
                      },
                    ]}
                  >
                    {isEditing ? (
                      <TextInput
                        style={styles.editableText}
                        value={displayText}
                        onChangeText={setDescription}
                        multiline
                        autoFocus
                        maxLength={100}
                        onBlur={() => setIsEditing(false)}
                      />
                    ) : (
                      <TouchableOpacity
                        onPress={() => setIsEditing(true)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.transcribedText}>{displayText}</Text>
                        <Text style={styles.editHint}>Нажмите для редактирования</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.clearButton}
                      onPress={async () => {
                        // Останавливаем запись, если она активна
                        if (voiceState === 'recording') {
                          await stopRecording();
                        }
                        
                        // Отменяем все операции Voice
                        if (Voice) {
                          try {
                            await Voice.cancel();
                            await Voice.stop();
                          } catch (e) {
                            // Игнорируем ошибки
                          }
                        }
                        
                        // Очищаем все состояния
                        setDescription('');
                        setTranscribedText('');
                        setPartialText('');
                        lastResultRef.current = '';
                        setIsEditing(false);
                        setVoiceState('idle');
                        stopSilenceTimer();
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.clearButtonText}>✕</Text>
                    </TouchableOpacity>
                  </Animated.View>
                )}

                <TouchableOpacity
                  style={styles.backToModeButton}
                  onPress={async () => {
                    if (voiceState === 'recording') {
                      await stopRecording();
                    }
                    if (Voice) {
                      try {
                        await Voice.cancel();
                        await Voice.stop();
                      } catch (e) {}
                    }
                    setInputMode(null);
                    setVoiceState('idle');
                    setDescription('');
                    setTranscribedText('');
                    setPartialText('');
                    setIsEditing(false);
                    stopSilenceTimer();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.backToModeButtonText}>
                    {t('addManualMeal.backToSelection') || '← Выбрать другой способ'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Manual Input Mode */}
            {inputMode === 'manual' && (
              <View style={styles.manualModeContainer}>
                <View style={styles.manualInputCard}>
                  <View style={styles.manualInputHeader}>
                    {pencilIcon ? (
                      <Image source={pencilIcon} style={styles.manualInputIcon} resizeMode="contain" />
                    ) : (
                      <Text style={styles.manualInputIconFallback}>✏️</Text>
                    )}
                    <Text style={styles.manualInputLabel}>
                      {t('addManualMeal.inputLabel')}
                    </Text>
              </View>
              <TextInput
                    style={[styles.manualInput, { height: Math.max(inputHeightRef.current, 140) }]}
                placeholder={t('addManualMeal.placeholder') as string}
                placeholderTextColor={COLORS.textLight}
                value={description}
                    onChangeText={(text) => {
                      setDescription(text);
                      // Auto-grow logic
                      const lines = text.split('\n').length;
                      inputHeightRef.current = Math.min(Math.max(140, lines * 24 + 32), 200);
                    }}
                maxLength={100}
                multiline
                numberOfLines={4}
                editable={!isAnalyzing}
                    autoFocus={true}
                    textAlignVertical="top"
              />
                  <View style={styles.characterCountContainer}>
                    <Text style={styles.characterCount}>
                      {description.length}/100
                    </Text>
                  </View>
            </View>

                  <TouchableOpacity
                  style={styles.backToModeButton}
                  onPress={() => {
                    setInputMode(null);
                    setDescription('');
                  }}
                    activeOpacity={0.7}
                  >
                  <Text style={styles.backToModeButtonText}>
                    {t('addManualMeal.backToSelection') || '← Выбрать другой способ'}
                  </Text>
                  </TouchableOpacity>
              </View>
            )}

            {/* Кнопка анализа */}
            {hasText && (
            <TouchableOpacity
              style={[
                styles.analyzeButton, 
                isAnalyzing && styles.analyzeButtonDisabled,
              ]}
              onPress={handleAnalyze}
                disabled={isAnalyzing}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isAnalyzing 
                  ? ['#9CA3AF', '#6B7280'] 
                    : buttonGradientColors
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.analyzeGradient}
              >
                  <Text style={styles.analyzeButtonText}>
                    {isAnalyzing 
                      ? t('addManualMeal.analyzing') 
                      : t('addManualMeal.analyze') || 'Распознать и посчитать'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  backButtonContainer: {
    paddingLeft: 8,
    paddingTop: 8,
  },
  content: {
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  modeSelection: {
    gap: 16,
    marginBottom: 32,
  },
  primaryCTA: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  primaryCTAGradient: {
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCTAIcon: {
    width: 72,
    height: 72,
    marginBottom: 16,
  },
  primaryCTAIconFallback: {
    fontSize: 72,
    marginBottom: 16,
  },
  primaryCTAText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  primaryCTASubtext: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  examplesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  examplesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  examplesList: {
    gap: 8,
  },
  exampleChip: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  exampleText: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 20,
  },
  secondaryCTA: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  secondaryCTAContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  secondaryCTAIcon: {
    width: 24,
    height: 24,
  },
  secondaryCTAIconFallback: {
    fontSize: 24,
  },
  secondaryCTAText: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
  },
  voiceModeContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  recordButtonContainer: {
    alignItems: 'center',
    marginBottom: 24,
    width: '100%',
  },
  recordCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  recordCircleGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 40,
  },
  waveformBar: {
    width: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    minHeight: 8,
  },
  processingContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    opacity: 0.8,
  },
  recordIcon: {
    width: 64,
    height: 64,
  },
  recordIconFallback: {
    fontSize: 64,
  },
  recordButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  transcribedCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    position: 'relative',
  },
  transcribedText: {
    fontSize: 17,
    color: COLORS.text,
    lineHeight: 26,
    paddingRight: 40,
  },
  editableText: {
    fontSize: 17,
    color: COLORS.text,
    lineHeight: 26,
    paddingRight: 40,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  editHint: {
    fontSize: 13,
    color: COLORS.textLight,
    marginTop: 8,
    fontStyle: 'italic',
  },
  clearButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 18,
    color: COLORS.text,
    fontWeight: '600',
  },
  backToModeButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  backToModeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textLight,
    textAlign: 'center',
  },
  manualModeContainer: {
    marginBottom: 32,
  },
  manualInputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    marginBottom: 16,
  },
  manualInputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  manualInputIcon: {
    width: 24,
    height: 24,
  },
  manualInputIconFallback: {
    fontSize: 24,
  },
  manualInputLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  manualInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    fontSize: 17,
    color: COLORS.text,
    textAlignVertical: 'top',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    lineHeight: 26,
  },
  characterCountContainer: {
    marginTop: 12,
    alignItems: 'flex-end',
  },
  characterCount: {
    fontSize: 13,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  analyzeButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    marginTop: 8,
  },
  analyzeButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  analyzeGradient: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzeButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
});

export default AddManualMealScreen;
