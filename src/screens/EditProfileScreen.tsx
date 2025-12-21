import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BackButton from '../components/BackButton';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';

const EditProfileScreen = ({ navigation }: any) => {
  const { userProfile, updateUserProfile, userData: onboardingUserData } = useOnboarding();
  const { t, language } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);
  
  const isFemale =
    userProfile?.gender &&
    (userProfile.gender.toLowerCase().includes('жен') || userProfile.gender.toLowerCase() === 'female');
  const accentColor = isFemale ? '#F472B6' : '#F97316';
  const accentColorDark = isFemale ? '#EC4899' : '#EA580C';
  const accentSoftBg = isFemale ? 'rgba(244,114,182,0.12)' : 'rgba(249,115,22,0.12)';
  const accentSoftBorder = isFemale ? 'rgba(244,114,182,0.35)' : 'rgba(249,115,22,0.35)';
  
  // Функция для перевода значений параметров
  const translateValue = (field: string, value: string | undefined): string => {
    if (!value) return '';
    const valueLower = value.toLowerCase();
    
    if (field === 'gender') {
      if (valueLower === 'male' || valueLower === 'мужской') {
        return language === 'ru' ? 'мужской' : language === 'kz' ? 'ер' : 'male';
      }
      if (valueLower === 'female' || valueLower === 'женский') {
        return language === 'ru' ? 'женский' : language === 'kz' ? 'әйел' : 'female';
      }
      return value;
    }
    
    if (field === 'goal') {
      if (valueLower === 'lose' || valueLower === 'похудение' || valueLower.includes('похуд')) {
        return language === 'ru' ? 'похудение' : language === 'kz' ? 'салмақ азайту' : 'weight loss';
      }
      if (valueLower === 'gain' || valueLower === 'набор массы' || valueLower.includes('набор')) {
        return language === 'ru' ? 'набор массы' : language === 'kz' ? 'салмақ арттыру' : 'mass gain';
      }
      if (valueLower === 'maintain' || valueLower === 'поддержание веса' || valueLower.includes('поддерж')) {
        return language === 'ru' ? 'поддержание веса' : language === 'kz' ? 'салмақты сақтау' : 'weight maintenance';
      }
      return value;
    }
    
    if (field === 'activityLevel') {
      if (valueLower === 'low' || valueLower === 'низкий' || valueLower.includes('низк')) {
        return language === 'ru' ? 'низкий' : language === 'kz' ? 'төмен' : 'low';
      }
      if (valueLower === 'moderate' || valueLower === 'средний' || valueLower.includes('средн')) {
        return language === 'ru' ? 'средний' : language === 'kz' ? 'орташа' : 'moderate';
      }
      if (valueLower === 'high' || valueLower === 'высокий' || valueLower.includes('высок')) {
        return language === 'ru' ? 'высокий' : language === 'kz' ? 'жоғары' : 'high';
      }
      if (valueLower === 'very-high' || valueLower === 'очень высокий' || valueLower.includes('очень')) {
        return language === 'ru' ? 'очень высокий' : language === 'kz' ? 'өте жоғары' : 'very high';
      }
      return value;
    }
    
    if (field === 'dietType') {
      if (valueLower === 'balanced' || valueLower === 'classic' || valueLower === 'всеядное' || valueLower.includes('всеядн')) {
        return language === 'ru' ? 'всеядное' : language === 'kz' ? 'барлық нәрсе жеуші' : 'omnivorous';
      }
      if (valueLower === 'vegetarian' || valueLower === 'вегетарианское' || valueLower.includes('вегетар')) {
        return language === 'ru' ? 'вегетарианское' : language === 'kz' ? 'вегетариандық' : 'vegetarian';
      }
      if (valueLower === 'vegan' || valueLower === 'веганское' || valueLower.includes('веган')) {
        return language === 'ru' ? 'веганское' : language === 'kz' ? 'вегандық' : 'vegan';
      }
      return value;
    }
    
    return value;
  };
  
  // Получаем текущие значения с учетом перевода
  const getCurrentValue = (field: string): string => {
    const value = userProfile?.[field as keyof typeof userProfile] || onboardingUserData?.[field as keyof typeof onboardingUserData] || '';
    return translateValue(field, String(value));
  };
  
  // Инициализируем состояние текущими значениями профиля
  const [formData, setFormData] = useState({
    name: userProfile?.name || onboardingUserData?.name || '',
    age: userProfile?.age ? String(userProfile.age) : onboardingUserData?.age ? String(onboardingUserData.age) : '',
    gender: getCurrentValue('gender'),
    height: userProfile?.height || onboardingUserData?.height || '',
    weight: userProfile?.weight || onboardingUserData?.weight || '',
    targetWeight: userProfile?.targetWeight || onboardingUserData?.targetWeight || '',
    goal: getCurrentValue('goal'),
    activityLevel: getCurrentValue('activityLevel'),
    dietType: getCurrentValue('dietType'),
  });

  // Обновляем форму при изменении профиля
  useEffect(() => {
    if (userProfile) {
      console.log('EditProfile: userProfile.age =', userProfile.age);
      setFormData({
        name: userProfile.name || '',
        age: userProfile.age ? String(userProfile.age) : (onboardingUserData?.age ? String(onboardingUserData.age) : ''),
        gender: getCurrentValue('gender'),
        height: userProfile.height || '',
        weight: userProfile.weight || '',
        targetWeight: userProfile.targetWeight || '',
        goal: getCurrentValue('goal'),
        activityLevel: getCurrentValue('activityLevel'),
        dietType: getCurrentValue('dietType'),
      });
    }
  }, [userProfile, language]);

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert(String(t('editProfile.error') || 'Ошибка'), String(t('editProfile.nameEmpty') || 'Имя не может быть пустым'));
      return;
    }

    setIsSaving(true);

    try {
      // Отправляем только измененные поля
      const updatedFields: any = {};
      Object.keys(formData).forEach(key => {
        const currentValue = formData[key as keyof typeof formData];
        const originalValue = userProfile?.[key as keyof typeof userProfile] || onboardingUserData?.[key as keyof typeof onboardingUserData];
        
        // Для числовых полей конвертируем в число
        if (key === 'age' && currentValue) {
          const numValue = parseInt(currentValue, 10);
          if (!isNaN(numValue) && numValue !== originalValue) {
            updatedFields[key] = numValue;
          }
        } else if (currentValue && String(currentValue) !== String(originalValue || '')) {
          updatedFields[key] = currentValue;
        }
      });

      // Если ничего не изменилось
      if (Object.keys(updatedFields).length === 0) {
        Alert.alert(String(t('editProfile.noChanges') || 'Уведомление'), String(t('editProfile.noChangesText') || 'Вы не внесли никаких изменений'));
        setIsSaving(false);
        return;
      }

      console.log('Saving profile with fields:', updatedFields);

      const result = await updateUserProfile(updatedFields);

      setIsSaving(false);

      if (result.success) {
        Alert.alert(
          String(t('editProfile.success') || 'Успешно'),
          String(t('editProfile.successText') || 'Ваш профиль обновлен'),
          [
            {
              text: 'OK',
              onPress: () => {
                navigation.goBack();
              }
            }
          ]
        );
      } else {
        Alert.alert(String(t('editProfile.error') || 'Ошибка'), result.error || String(t('editProfile.errorText') || 'Не удалось обновить профиль'));
      }
    } catch (error: any) {
      setIsSaving(false);
      Alert.alert(String(t('editProfile.error') || 'Ошибка'), String(t('editProfile.saveError') || 'Произошла ошибка при сохранении'));
      console.error('Save error:', error);
    }
  };

  const renderInputField = (
    label: string,
    field: keyof typeof formData,
    placeholder: string,
    keyboardType: any = 'default'
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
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
    options: string[]
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.optionsContainer}>
        {options.map((option) => {
          const translatedOption = translateValue(field, option);
          const isSelected = formData[field] === translatedOption || formData[field] === option;
          return (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionChip,
                isSelected && {
                  backgroundColor: accentColor,
                  borderColor: accentColor,
                  shadowColor: accentColor,
                },
              ]}
              onPress={() => updateField(field, translatedOption)}
              disabled={isSaving}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.optionChipText,
                  isSelected && { color: '#FFFFFF' }
                ]}
              >
                {translatedOption}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Кнопка назад и заголовок */}
            <View style={styles.headerSection}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
              >
                <Text style={styles.backIcon}>←</Text>
              </TouchableOpacity>
              <View style={styles.header}>
                <Text style={styles.title}>{String(t('editProfile.title') || 'Редактировать профиль')}</Text>
                <Text style={styles.subtitle}>
                  {String(t('editProfile.subtitle') || 'Обновите свои данные для более точных рекомендаций')}
                </Text>
              </View>
            </View>

            {/* Основная информация */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>{String(t('editProfile.mainInfo') || 'Основная информация')}</Text>
              <View style={styles.divider} />
              {renderInputField(String(t('editProfile.name') || 'Имя'), 'name', String(t('editProfile.namePlaceholder') || 'Ваше имя'))}
              {renderInputField(String(t('age.title') || 'Возраст'), 'age', String(t('age.unit') || 'лет'), 'numeric')}
              {renderSelectField(String(t('editProfile.gender') || 'Пол'), 'gender', t('editProfile.genderOptions') as string[])}
            </View>

            {/* Физические параметры */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>{String(t('editProfile.physicalParams') || 'Физические параметры')}</Text>
              <View style={styles.divider} />
              {renderInputField(String(t('editProfile.height') || 'Рост (см)'), 'height', String(t('editProfile.heightPlaceholder') || '180'), 'numeric')}
              {renderInputField(String(t('editProfile.currentWeight') || 'Текущий вес (кг)'), 'weight', String(t('editProfile.currentWeightPlaceholder') || '75'), 'numeric')}
              {renderInputField(String(t('editProfile.targetWeight') || 'Целевой вес (кг)'), 'targetWeight', String(t('editProfile.targetWeightPlaceholder') || '70'), 'numeric')}
            </View>

            {/* Цели и активность */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>{String(t('editProfile.goalsActivity') || 'Цели и активность')}</Text>
              <View style={styles.divider} />
              {renderSelectField(
                String(t('editProfile.goal') || 'Цель'),
                'goal',
                t('editProfile.goalOptions') as string[]
              )}
              {renderSelectField(
                String(t('editProfile.activityLevel') || 'Уровень активности'),
                'activityLevel',
                t('editProfile.activityOptions') as string[]
              )}
            </View>

            {/* Питание */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>{String(t('editProfile.nutrition') || 'Питание')}</Text>
              <View style={styles.divider} />
              {renderSelectField(
                String(t('editProfile.dietType') || 'Тип питания'),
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
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.saveButtonText}>
                {isSaving ? String(t('editProfile.saving') || 'Сохранение...') : String(t('editProfile.save') || 'Сохранить изменения')}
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
    backgroundColor: '#FAFBFC',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 24,
    paddingBottom: 140,
  },
  content: {
    gap: 24,
  },
  headerSection: {
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  backIcon: {
    fontSize: 24,
    color: '#111827',
    fontWeight: '600',
  },
  header: {
    alignItems: 'center',
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
    fontWeight: '500',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    marginHorizontal: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    fontWeight: '500',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  optionChip: {
    backgroundColor: '#F9FAFB',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  optionChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    letterSpacing: 0.2,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 36,
    paddingTop: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    backdropFilter: 'blur(20px)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(243, 244, 246, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  saveButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  saveGradient: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

export default EditProfileScreen;
