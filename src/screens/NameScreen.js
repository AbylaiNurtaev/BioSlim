import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Dimensions, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen, scaleHeight, scaleFont } from '../utils/responsive';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const NameScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const { t } = useLanguage();
  const [name, setName] = useState(userData.name);
  const [isFocused, setIsFocused] = useState(false);
  const insets = useSafeAreaInsets();
  const isVerySmall = isVerySmallScreen();

  const handleNext = () => {
    updateUserData('name', name);
    navigation.navigate('NiceToMeetYou', { name });
  };

  const showButton = isFocused || name;

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => {
          if (navigation?.canGoBack?.() && navigation.canGoBack()) {
            navigation.goBack();
            return;
          }
          navigation.navigate('ReturningUser');
        }}
        currentStep={1}
        totalSteps={9}
      />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.headerContainer, isVerySmall && styles.headerContainerSmall]}>
            <Text style={styles.title}>{t('name.title')}</Text>
            <Text style={styles.subtitle}>{t('name.subtitle')}</Text>
          </View>

          <View style={[styles.inputContainer, isVerySmall && styles.inputContainerSmall]}>
            <TextInput
              style={styles.input}
              placeholder={t('name.placeholder')}
              placeholderTextColor={COLORS.textLight}
              value={name}
              onChangeText={setName}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
            />
          </View>

          <View style={[styles.buttonContainer, isVerySmall && styles.buttonContainerSmall]}>
            <TouchableOpacity
              style={[
                styles.button, 
                !name && !isFocused && styles.buttonDisabled,
                isFocused && styles.buttonFocused
              ]}
              onPress={handleNext}
              disabled={!name}
            >
              <Text style={styles.buttonText}>{t('name.nextButton')}</Text>
            </TouchableOpacity>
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
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 100,
    minHeight: '100%',
  },
  headerContainer: {
    marginTop: 0,
    marginBottom: 0,
  },
  headerContainerSmall: {
    marginTop: 0,
    marginBottom: 0,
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
    marginBottom: 0,
  },
  inputContainerSmall: {
    flex: 0,
    justifyContent: 'center',
    marginBottom: 0,
    minHeight: 200,
  },
  input: {
    fontSize: 18,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
    paddingVertical: 12,
    color: COLORS.text,
  },
  buttonContainer: {
    paddingBottom: 20,
  },
  buttonContainerSmall: {
    paddingBottom: Math.max(20, scaleHeight(20)),
  },
  button: {
    backgroundColor: COLORS.primary,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.3,
  },
  buttonDisabled: {
    backgroundColor: COLORS.textLight,
    opacity: 0.3,
  },
  buttonFocused: {
    opacity: 1,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default NameScreen;

