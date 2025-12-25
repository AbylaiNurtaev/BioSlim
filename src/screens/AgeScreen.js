import React, { useMemo, useState } from 'react';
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

  const initialAge = useMemo(() => {
    if (userData.age && userData.age >= 13 && userData.age <= 100) {
      return userData.age;
    }
    return 25;
  }, [userData.age]);

  const [selectedAge, setSelectedAge] = useState(initialAge);

  const handleNext = () => {
    updateUserData('age', selectedAge);
    setTimeout(() => {
      navigation.navigate('Gender');
    }, 300);
  };

  const isValid = selectedAge >= 13 && selectedAge <= 100;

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
            {Platform.OS === 'ios' ? (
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
            ) : (
              <WheelPicker
                selectedIndex={ageValues.indexOf(selectedAge)}
                options={ageValues.map(v => String(v))}
                onChange={(index) => setSelectedAge(ageValues[index])}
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
            style={[styles.button, !isValid && styles.buttonDisabled]}
            onPress={handleNext}
            disabled={!isValid}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={isValid ? buttonGradientColors : ['#d1d5db', '#9ca3af']}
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
    // transform: [{ scaleY: Platform.OS === 'ios' ? 1.35 : 1 }],
  },

  pickerItem: {
    fontSize: 40,
    fontWeight: '800',
    height: 300,          // 🔥 КЛЮЧЕВО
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
  },

  wheelPickerIndicator: {
    backgroundColor: 'rgba(249, 115, 22, 0.05)',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: 'rgba(17, 24, 39, 0.1)',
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
