import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';

const TargetWeightScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const [targetWeight, setTargetWeight] = useState(userData.targetWeight);

  const getTitle = () => {
    if (userData.goal === 'lose') return 'До какого веса хотите похудеть?';
    if (userData.goal === 'gain') return 'До какого веса хотите набрать?';
    return 'Какой ваш целевой вес?';
  };

  const handleNext = () => {
    updateUserData('targetWeight', targetWeight);
    navigation.navigate('Speed');
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={7}
        totalSteps={10}
      />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{getTitle()}</Text>
          <Text style={styles.subtitle}>Установите реалистичную цель</Text>
        </View>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="65"
            placeholderTextColor={COLORS.textLight}
            value={targetWeight}
            onChangeText={setTargetWeight}
            keyboardType="numeric"
          />
          <Text style={styles.unit}>кг</Text>
        </View>

        <TouchableOpacity
          style={[styles.button, !targetWeight && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={!targetWeight}
        >
          <Text style={styles.buttonText}>Далее</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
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
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  headerContainer: {
    marginTop: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  inputContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  input: {
    fontSize: 48,
    fontWeight: '700',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
    paddingVertical: 12,
    color: COLORS.text,
    textAlign: 'center',
    minWidth: 120,
  },
  unit: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.textLight,
    marginLeft: 12,
  },
  button: {
    backgroundColor: COLORS.primary,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: COLORS.textLight,
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default TargetWeightScreen;

