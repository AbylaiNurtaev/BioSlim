import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TextInput, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import NavBar from '../components/NavBar';
import ModernInput from '../components/ModernInput';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen, scaleHeight } from '../utils/responsive';
import { Picker } from '@react-native-picker/picker';
import WheelPicker from 'react-native-wheely';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const HeightWeightScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t, language } = useLanguage();
  const isEnglish = language === 'en';
  const insets = useSafeAreaInsets();
  const isVerySmall = isVerySmallScreen();
  
  // Рассчитываем отступ сверху для переключателей (чуть выше середины экрана)
  const pickerTopOffset = useMemo(() => {
    const availableHeight = SCREEN_HEIGHT - insets.top - insets.bottom;
    const headerHeight = 120; // Примерная высота заголовка
    const pickerHeight = 220; // Высота пикера (44 * 5)
    // Размещаем на ~30% от верха доступной области (чуть выше середины)
    // Центр экрана был бы на 50%, мы делаем 30% чтобы было заметно выше
    return Math.max(20, (availableHeight * 0.30) - headerHeight);
  }, [SCREEN_HEIGHT, insets.top, insets.bottom]);

  const heightValues = useMemo(() => {
    const arr = [];
    for (let v = 120; v <= 220; v += 1) arr.push(v);
    return arr;
  }, []);

  const weightValues = useMemo(() => {
    const arr = [];
    for (let v = 30; v <= 200; v += 1) arr.push(v);
    return arr;
  }, []);

  const getSafeWheelIndex = (value, values) => {
    if (!values.length) return 0;
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return 0;
    const exactIndex = values.indexOf(numericValue);
    if (exactIndex !== -1) return exactIndex;
    return values.reduce((closestIndex, currentValue, currentIndex) => {
      const closestValue = values[closestIndex];
      return Math.abs(currentValue - numericValue) < Math.abs(closestValue - numericValue)
        ? currentIndex
        : closestIndex;
    }, 0);
  };

  const clampToRange = (value, min, max, fallback) => {
    // В userData часто лежат пустые строки '', не считаем их значением
    if (value === '' || value === null || value === undefined) return fallback;
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  };

  // Дефолт по требованию: 170см / 60кг
  const initialHeight = useMemo(() => clampToRange(userData.height, 120, 220, 170), [userData.height]);
  const initialWeight = useMemo(() => clampToRange(userData.weight, 30, 200, 60), [userData.weight]);

  const [heightCm, setHeightCm] = useState(initialHeight);
  const [weightKg, setWeightKg] = useState(initialWeight);
  const [pickerKey, setPickerKey] = useState(0);

  // Для английского: рост в футах/дюймах, вес в фунтах
  // Для остальных: рост в см, вес в кг
  const [height, setHeight] = useState(userData.height || '');
  const [weight, setWeight] = useState(userData.weight || '');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [weightLbs, setWeightLbs] = useState('');

  // Конвертация футов/дюймов в см
  const convertFeetInchesToCm = (feet, inches) => {
    const feetNum = parseFloat(feet) || 0;
    const inchesNum = parseFloat(inches) || 0;
    const totalInches = feetNum * 12 + inchesNum;
    return Math.round(totalInches * 2.54);
  };

  // Конвертация фунтов в кг
  const convertLbsToKg = (lbs) => {
    const lbsNum = parseFloat(lbs) || 0;
    return (lbsNum * 0.453592).toFixed(1);
  };

  // Конвертация см в футы/дюймы (для отображения)
  const convertCmToFeetInches = (cm) => {
    const cmNum = parseFloat(cm) || 0;
    const totalInches = cmNum / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return { feet: feet.toString(), inches: inches.toString() };
  };

  // Конвертация кг в фунты (для отображения)
  const convertKgToLbs = (kg) => {
    const kgNum = parseFloat(kg) || 0;
    return Math.round(kgNum / 0.453592).toString();
  };

  // Инициализация и конвертация значений при изменении языка
  useEffect(() => {
    if (isEnglish) {
      // Конвертируем см в футы/дюймы
      if (userData.height) {
        const converted = convertCmToFeetInches(userData.height);
        setHeightFeet(converted.feet);
        setHeightInches(converted.inches);
      }
      // Конвертируем кг в фунты
      if (userData.weight) {
        setWeightLbs(convertKgToLbs(userData.weight));
      }
    } else {
      // Для не-английского: используем метрическую систему
      if (userData.height) {
        setHeight(userData.height);
      }
      if (userData.weight) {
        setWeight(userData.weight);
      }
    }
  }, [isEnglish, userData.height, userData.weight]);

  // Sync wheel picker when userData changes (metric)
  useEffect(() => {
    if (isEnglish) return;
    const nextH = clampToRange(userData.height, 120, 220, 170);
    const nextW = clampToRange(userData.weight, 30, 200, 60);
    setHeightCm(nextH);
    setWeightKg(nextW);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnglish]);

  // Force re-render of WheelPicker on Android when component mounts
  useEffect(() => {
    if (Platform.OS === 'android' && !isEnglish) {
      // Small delay to ensure component is fully mounted, then force re-render
      const timer = setTimeout(() => {
        setPickerKey(prev => prev + 1);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isEnglish]);

  const handleNext = () => {
    let heightForAPI = height;
    let weightForAPI = weight;

    // Конвертируем для английского языка
    if (isEnglish) {
      if (heightFeet && heightInches) {
        heightForAPI = convertFeetInchesToCm(heightFeet, heightInches).toString();
      }
      if (weightLbs) {
        weightForAPI = convertLbsToKg(weightLbs);
      }
    } else {
      heightForAPI = String(heightCm);
      weightForAPI = String(weightKg);
    }

    // Сохраняем в см и кг для API
    updateUserData('height', heightForAPI);
    updateUserData('weight', weightForAPI);
    navigation.navigate('BMI');
  };
  
  // Получаем пол пользователя для цвета кнопки
  const gender = userData.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  
  // Цвета градиента в зависимости от пола
  const buttonGradientColors = isMale 
    ? ['#FF6B35', '#F7931E'] // Оранжевый для мужчин
    : ['#EC4899', '#DB2777']; // Розовый для женщин

  // Кнопка активна если есть хотя бы какой-то ввод
  // Для английского: проверяем наличие хотя бы одного значения
  // Для метрической системы: всегда есть дефолтные значения (170/60), так что всегда true
  const hasInput = isEnglish
    ? ((heightFeet && heightFeet.trim().length > 0) || (heightInches && heightInches.trim().length > 0) || (weightLbs && weightLbs.trim().length > 0))
    : true; // Для метрической системы всегда есть значения по умолчанию
  
  // Валидация для английского и других языков (для проверки корректности данных)
  const isValid = isEnglish
    ? (heightFeet && heightInches && parseFloat(heightFeet) > 0 && parseFloat(heightInches) >= 0 && parseFloat(heightInches) < 12 && weightLbs && parseFloat(weightLbs) > 0)
    : (heightCm > 0 && weightKg > 0);

  return (
    <SafeAreaView style={styles.container}>
      <NavBar onBack={() => navigation.goBack()} currentStep={3} totalSteps={9} />

      {/* Важно: чтобы не было warning про VirtualizedLists, НЕ оборачиваем вертикальные FlatList в вертикальный ScrollView */}
      {isEnglish ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.content}
          keyboardVerticalOffset={20}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="always"
          >
            <View style={styles.headerContainer}>
              <Text style={styles.title}>{t('heightWeight.title')}</Text>
              <Text style={styles.subtitle}>{t('heightWeight.subtitle')}</Text>
            </View>

            <View style={styles.inputsContainer}>
              <>
                {/* Рост в футах и дюймах для английского */}
                <View style={styles.dualInputContainer}>
                  <View style={styles.dualInputWrapper}>
                    <Text style={styles.dualInputLabel}>{t('heightWeight.height')}</Text>
                    <View style={styles.dualInputRow}>
                      <View style={styles.dualInputItem}>
                        <TextInput
                          style={styles.dualInput}
                          placeholder="5"
                          value={heightFeet}
                          onChangeText={setHeightFeet}
                          keyboardType="numeric"
                          placeholderTextColor="#9ca3af"
                        />
                        <Text style={styles.dualInputUnit}>ft</Text>
                      </View>
                      <View style={styles.dualInputItem}>
                        <TextInput
                          style={styles.dualInput}
                          placeholder="10"
                          value={heightInches}
                          onChangeText={setHeightInches}
                          keyboardType="numeric"
                          placeholderTextColor="#9ca3af"
                        />
                        <Text style={styles.dualInputUnit}>in</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Вес в фунтах для английского */}
                <ModernInput
                  label={t('heightWeight.weight')}
                  unit={t('heightWeight.weightUnit')}
                  icon="⚖️"
                  placeholder={t('heightWeight.weightPlaceholder')}
                  value={weightLbs}
                  onChangeText={setWeightLbs}
                  color="#8b5cf6"
                />
              </>
            </View>
          </ScrollView>

          <View style={[styles.buttonWrapper, isVerySmall && styles.buttonWrapperSmall]}>
            <TouchableOpacity
              style={[styles.button, !hasInput && styles.buttonDisabled]}
              onPress={handleNext}
              disabled={!hasInput}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={hasInput ? buttonGradientColors : ['#d1d5db', '#9ca3af']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonText}>{t('heightWeight.continue')}</Text>
                {Platform.OS !== 'android' && <Text style={styles.buttonEmoji}>→</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      ) : (
        <View style={styles.content}>
          <View style={[styles.scrollContent, styles.metricContent]}>
            <View style={styles.headerContainer}>
              <Text style={styles.title}>{t('heightWeight.title')}</Text>
              <Text style={styles.subtitle}>{t('heightWeight.subtitle')}</Text>
            </View>

            <View style={styles.inputsContainer}>
              <View style={[styles.wheelsRow, { marginTop: pickerTopOffset }]}>
                <View style={styles.wheelColumn}>
                  <Text style={styles.wheelLabel}>{t('heightWeight.height')}</Text>
                  <View style={styles.pickerBox}>
                    {Platform.OS === 'ios' ? (
                      <Picker
                        selectedValue={heightCm}
                        onValueChange={(v) => setHeightCm(Number(v))}
                        style={styles.picker}
                        itemStyle={styles.pickerItem}
                      >
                        {heightValues.map(v => (
                          <Picker.Item key={`h-${v}`} label={String(v)} value={v} />
                        ))}
                      </Picker>
                    ) : (
                      <WheelPicker
                        key={`height-${heightCm}-${pickerKey}`}
                        selectedIndex={getSafeWheelIndex(heightCm, heightValues)}
                        options={heightValues.map(v => String(v))}
                        onChange={(index) => setHeightCm(heightValues[index])}
                        containerStyle={styles.wheelPickerContainer}
                        itemTextStyle={styles.wheelPickerText}
                        selectedIndicatorStyle={styles.wheelPickerIndicator}
                        itemHeight={44}
                        decelerationRate="fast"
                      />
                    )}
                  </View>
                  <Text style={styles.wheelUnit}>{t('heightWeight.heightUnit')}</Text>
                </View>

                <View style={styles.wheelColumn}>
                  <Text style={styles.wheelLabel}>{t('heightWeight.weight')}</Text>
                  <View style={styles.pickerBox}>
                    {Platform.OS === 'ios' ? (
                      <Picker
                        selectedValue={weightKg}
                        onValueChange={(v) => setWeightKg(Number(v))}
                        style={styles.picker}
                        itemStyle={styles.pickerItem}
                      >
                        {weightValues.map(v => (
                          <Picker.Item key={`w-${v}`} label={String(v)} value={v} />
                        ))}
                      </Picker>
                    ) : (
                      <WheelPicker
                        key={`weight-${weightKg}-${pickerKey}`}
                        selectedIndex={getSafeWheelIndex(weightKg, weightValues)}
                        options={weightValues.map(v => String(v))}
                        onChange={(index) => setWeightKg(weightValues[index])}
                        containerStyle={styles.wheelPickerContainer}
                        itemTextStyle={styles.wheelPickerText}
                        selectedIndicatorStyle={styles.wheelPickerIndicator}
                        itemHeight={44}
                        decelerationRate="fast"
                      />
                    )}
                  </View>
                  <Text style={styles.wheelUnit}>{t('heightWeight.weightUnit')}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.buttonWrapper, isVerySmall && styles.buttonWrapperSmall]}>
            <TouchableOpacity
              style={[styles.button, !hasInput && styles.buttonDisabled]}
              onPress={handleNext}
              disabled={!hasInput}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={hasInput ? buttonGradientColors : ['#d1d5db', '#9ca3af']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonText}>{t('heightWeight.continue')}</Text>
                {Platform.OS !== 'android' && <Text style={styles.buttonEmoji}>→</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  metricContent: {
    flex: 1,
    paddingBottom: 24,
  },
  headerContainer: {
    marginTop: 32,
    marginBottom: 32,
  },
  wheelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  wheelColumn: {
    flex: 1,
    alignItems: 'center',
  },
  wheelLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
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
    backgroundColor: 'rgba(45, 31, 22, 0.05)',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: 'rgba(17, 24, 39, 0.1)',
  },
  wheelUnit: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textLight,
  },
  buttonWrapper: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    paddingTop: 8,
  },
  buttonWrapperSmall: {
    paddingBottom: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
  },
  inputsContainer: {
    marginBottom: 24,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#f0f9ff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    marginBottom: 24,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },
  button: {
    borderRadius: 30,
    overflow: 'hidden',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    shadowOpacity: 0.1,
  },
  buttonGradient: {
    height: 60,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 18,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 8,
    letterSpacing: 0.5,
  },
  buttonEmoji: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  dualInputContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  dualInputWrapper: {
    width: '100%',
  },
  dualInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 16,
  },
  dualInputRow: {
    flexDirection: 'row',
    gap: 16,
  },
  dualInputItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    borderBottomWidth: 2,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 8,
  },
  dualInput: {
    fontSize: 48,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    padding: 0,
    minHeight: 60,
  },
  dualInputUnit: {
    fontSize: 24,
    fontWeight: '600',
    color: '#9ca3af',
    marginLeft: 8,
  },
});

export default HeightWeightScreen;

