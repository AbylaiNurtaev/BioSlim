import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import NavBar from '../components/NavBar';
import { Picker } from '@react-native-picker/picker';
import WheelPicker from 'react-native-wheely';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const AgeScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();

  const gender = userData.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';

  const buttonGradientColors = isMale
    ? ['#F97316', '#EA580C']
    : ['#EC4899', '#DB2777'];

  const ageValues = useMemo(() => {
    const arr = [];
    for (let i = 4; i <= 100; i++) arr.push(i);
    return arr;
  }, []);

  const ageOptions = useMemo(() => {
    return ageValues.map(v => String(v));
  }, [ageValues]);

  const initialAge = useMemo(() => {
    const n = Number(userData.age);
    return Number.isFinite(n) && n >= 4 && n <= 100 ? n : 25;
  }, [userData.age]);

  const [selectedAge, setSelectedAge] = useState(initialAge);
  const [pickerKey, setPickerKey] = useState(0);
  const [isPickerReady, setIsPickerReady] = useState(false);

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

  // Force re-render of WheelPicker on Android when component mounts
  useEffect(() => {
    if (Platform.OS === 'android') {
      // Small delay to ensure component is fully mounted, then force re-render
      const timer = setTimeout(() => {
        setIsPickerReady(true);
        setPickerKey(prev => prev + 1);
      }, 150);
      return () => clearTimeout(timer);
    } else {
      setIsPickerReady(true);
    }
  }, []);

  const handleNext = () => {
    updateUserData('age', selectedAge);
    navigation.navigate('Gender');
  };

  const handleAgeChange = useCallback((index) => {
    if (index >= 0 && index < ageValues.length) {
      setSelectedAge(ageValues[index]);
    }
  }, [ageValues]);

  const selectedIndex = useMemo(() => {
    return getSafeWheelIndex(selectedAge, ageValues);
  }, [selectedAge, ageValues]);

  const hasInput = selectedAge >= 4 && selectedAge <= 100;

  return (
    <SafeAreaView style={styles.container}>
      <NavBar onBack={() => navigation.goBack()} currentStep={2} totalSteps={9} />

      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{t('age.title')}</Text>
          <Text style={styles.subtitle}>{t('age.subtitle')}</Text>
        </View>

        <View style={styles.pickerContainer}>
          <View style={styles.pickerBox}>
            {/* 🍏 iOS — ОСТАЁТСЯ КАК ЕСТЬ */}
            {Platform.OS === 'ios' && (
              <Picker
                selectedValue={selectedAge}
                onValueChange={(v) => setSelectedAge(Number(v))}
                style={styles.picker}
                itemStyle={styles.pickerItem}
              >
                {ageValues.map(v => (
                  <Picker.Item key={`age-${v}`} label={`${v}`} value={v} />
                ))}
              </Picker>
            )}

            {/* 🤖 ANDROID — СТАБИЛЬНЫЙ WHEEL */}
            {Platform.OS === 'android' && ageOptions.length > 0 && isPickerReady && (
              <WheelPicker
                selectedIndex={selectedIndex}
                options={ageOptions}
                onChange={handleAgeChange}
                containerStyle={styles.wheelPickerContainer}
                itemTextStyle={styles.wheelPickerText}
                selectedIndicatorStyle={styles.wheelPickerIndicator}
                itemHeight={60}
                decelerationRate="fast"
              />
            )}
          </View>

          <Text style={styles.pickerUnit}>{t('age.unit')}</Text>
        </View>

        <View style={styles.buttonWrapper}>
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
              <Text style={styles.buttonText}>{t('age.continue')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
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
    paddingHorizontal: 24,
  },
  headerContainer: {
    marginTop: 32,
    marginBottom: 40,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  pickerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  pickerBox: {
    width: '100%',
    height: 300,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(17, 24, 39, 0.08)',
    overflow: 'hidden',
  },
  picker: {
    width: '100%',
    height: 300,
  },
  pickerItem: {
    fontSize: 40,
    fontWeight: '800',
    height: 300,
    textAlign: 'center',
    color: '#111827',
  },
  wheelPickerContainer: {
    width: '100%',
    height: 300,
  },
  wheelPickerText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },
  wheelPickerIndicator: {
    backgroundColor: 'rgba(17, 24, 39, 0.1)',
    borderRadius: 10,
  },
  pickerUnit: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textLight,
  },
  buttonWrapper: {
    paddingBottom: 20,
  },
  button: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  buttonDisabled: {
    opacity: 0.8,
  },
  buttonGradient: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default AgeScreen;
