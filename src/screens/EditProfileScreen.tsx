import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

const EditProfileScreen = ({ navigation }: any) => {
  const { userProfile, updateUserProfile } = useOnboarding();
  const { t } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);
  const isFemale =
    userProfile?.gender &&
    (userProfile.gender.toLowerCase().includes('жен') || userProfile.gender.toLowerCase() === 'female');
  const accentColor = isFemale ? '#F472B6' : '#F97316';
  const accentColorDark = isFemale ? '#EC4899' : '#EA580C';
  const accentSoftBg = isFemale ? 'rgba(244,114,182,0.12)' : 'rgba(249,115,22,0.12)';
  const accentSoftBorder = isFemale ? 'rgba(244,114,182,0.35)' : 'rgba(249,115,22,0.35)';
  
  // Инициализируем состояние текущими значениями профиля
  const [formData, setFormData] = useState({
    name: userProfile?.name || '',
    gender: userProfile?.gender || '',
    height: userProfile?.height || '',
    weight: userProfile?.weight || '',
    targetWeight: userProfile?.targetWeight || '',
    goal: userProfile?.goal || '',
    dietType: userProfile?.dietType || '',
    speed: userProfile?.speed || '',
  });

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert(t('editProfile.error'), t('editProfile.nameEmpty'));
      return;
    }

    setIsSaving(true);

    try {
      // Отправляем только измененные поля
      const updatedFields: any = {};
      Object.keys(formData).forEach(key => {
        if (formData[key as keyof typeof formData] && formData[key as keyof typeof formData] !== userProfile?.[key as keyof typeof userProfile]) {
          updatedFields[key] = formData[key as keyof typeof formData];
        }
      });

      // Если ничего не изменилось
      if (Object.keys(updatedFields).length === 0) {
        Alert.alert(t('editProfile.noChanges'), t('editProfile.noChangesText'));
        setIsSaving(false);
        return;
      }

      console.log('Saving profile with fields:', updatedFields);

      const result = await updateUserProfile(updatedFields);

      setIsSaving(false);

      if (result.success) {
        Alert.alert(
          t('editProfile.success'),
          t('editProfile.successText'),
          [
            {
              text: 'OK',
              onPress: () => {
                // Обновляем профиль заново, чтобы сбросить кэш и увидеть новые данные
                navigation.goBack();
              }
            }
          ]
        );
      } else {
        Alert.alert(t('editProfile.error'), result.error || t('editProfile.errorText'));
      }
    } catch (error: any) {
      setIsSaving(false);
      Alert.alert(t('editProfile.error'), t('editProfile.saveError'));
      console.error('Save error:', error);
    }
  };

  const renderInputField = (
    label: string,
    field: keyof typeof formData,
    placeholder: string,
    keyboardType: any = 'default',
    icon?: string
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>
        {icon && <Text>{icon} </Text>}
        {label}
      </Text>
      <TextInput
        style={styles.input}
        value={formData[field]}
        onChangeText={(value) => updateField(field, value)}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textLight}
        keyboardType={keyboardType}
        editable={!isSaving}
      />
    </View>
  );

  const renderSelectField = (
    label: string,
    field: keyof typeof formData,
    options: string[],
    icon?: string
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>
        {icon && <Text>{icon} </Text>}
        {label}
      </Text>
      <View style={styles.optionsContainer}>
        {options.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.optionChip,
              formData[field] === option && {
                backgroundColor: accentColor,
                borderColor: accentColor,
                shadowColor: accentColor,
              },
            ]}
            onPress={() => updateField(field, option)}
            disabled={isSaving}
          >
            <Text
              style={[
                styles.optionChipText,
                formData[field] === option && { color: '#FFFFFF' }
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <BackButton onPress={() => navigation.goBack()} />
        
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Заголовок */}
            <View style={styles.header}>
              <Text style={styles.emoji}>✏️</Text>
              <Text style={styles.title}>{t('editProfile.title')}</Text>
              <Text style={styles.subtitle}>
                {t('editProfile.subtitle')}
              </Text>
            </View>

            {/* Основная информация */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>👤 {t('editProfile.mainInfo')}</Text>
              {renderInputField(t('editProfile.name'), 'name', t('editProfile.namePlaceholder'))}
              {renderSelectField(t('editProfile.gender'), 'gender', t('editProfile.genderOptions') as string[])}
            </View>

            {/* Физические параметры */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>📏 {t('editProfile.physicalParams')}</Text>
              {renderInputField(t('editProfile.height'), 'height', t('editProfile.heightPlaceholder'), 'numeric', '📐')}
              {renderInputField(t('editProfile.currentWeight'), 'weight', t('editProfile.currentWeightPlaceholder'), 'numeric', '⚖️')}
              {renderInputField(t('editProfile.targetWeight'), 'targetWeight', t('editProfile.targetWeightPlaceholder'), 'numeric', '🎯')}
            </View>

            {/* Цели и активность */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>🎯 {t('editProfile.goalsActivity')}</Text>
              {renderSelectField(
                t('editProfile.goal'),
                'goal',
                t('editProfile.goalOptions') as string[]
              )}
              {renderSelectField(
                t('editProfile.speed'),
                'speed',
                t('editProfile.speedOptions') as string[]
              )}
            </View>

            {/* Питание */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>🍽️ {t('editProfile.nutrition')}</Text>
              {renderSelectField(
                t('editProfile.dietType'),
                'dietType',
                t('editProfile.dietOptions') as string[]
              )}
            </View>
          </View>
        </ScrollView>

        {/* Кнопка сохранения */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            <LinearGradient
            colors={isSaving ? ['#9CA3AF', '#6B7280'] : [accentColor, accentColorDark]}
              style={styles.saveGradient}
            >
              <Text style={styles.saveButtonText}>
                {isSaving ? t('editProfile.saving') : `✓ ${t('editProfile.save')}`}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 32,
    gap: 14,
  },
  content: {
    gap: 14,
  },
  header: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 12,
  },
  emoji: {
    fontSize: 52,
    marginBottom: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(65,77,84,0.7)',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
    letterSpacing: -0.2,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    gap: 10,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    borderWidth: 1.2,
    borderColor: 'rgba(148,163,184,0.35)',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(148,163,184,0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  optionChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  saveButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  saveGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});

export default EditProfileScreen;

