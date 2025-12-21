import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Animated,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Copy, Share2 } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { COLORS } from '../constants/colors';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '@clerk/clerk-expo';
import { apiService } from '../services/api';
import { SkeletonLoader } from '../components/SkeletonLoader';

const ProfileScreen = ({ navigation }: any) => {
  const {
    userProfile,
    isLoadingProfile,
    logoutUser,
    loadUserProfile,
    authToken,
    updateUserProfile,
  } = useOnboarding();
  const { t, language, setLanguage } = useLanguage();
  const { signOut } = useAuth();
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [isUpdatingWeight, setIsUpdatingWeight] = useState(false);
  const fadeAnims = useMemo(() => Array.from({ length: 10 }, () => new Animated.Value(0)), []);

  // Хелпер для безопасного получения строки из перевода
  const getTranslationString = useCallback((key: string, fallback: string = ''): string => {
    const value = t(key);
    if (Array.isArray(value)) {
      return value[0] || fallback;
    }
    return value || fallback;
  }, [t]);

  // Конвертация кг в фунты
  const convertKgToLbs = useCallback((kg: number): number => {
    return Math.round(kg / 0.453592);
  }, []);

  // Конвертация см в футы и дюймы
  const convertCmToFeetInches = useCallback((cm: number): { feet: number; inches: number } => {
    const totalInches = cm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return { feet, inches };
  }, []);

  // Получение единицы измерения веса
  const getWeightUnit = useCallback((): string => {
    return language === 'en' ? 'lbs' : String(getTranslationString('profile.weightUnit', 'кг'));
  }, [language, getTranslationString]);

  // Форматирование веса с учетом языка
  const formatWeight = useCallback((weightKg: number | string | undefined): string => {
    if (!weightKg) return '—';
    const weight = typeof weightKg === 'string' ? parseFloat(weightKg) : weightKg;
    if (isNaN(weight)) return '—';
    
    if (language === 'en') {
      return `${convertKgToLbs(weight)} ${getWeightUnit()}`;
    }
    return `${weight} ${getWeightUnit()}`;
  }, [language, convertKgToLbs, getWeightUnit]);

  // Форматирование роста с учетом языка
  const formatHeight = useCallback((heightCm: number | string | undefined): string => {
    if (!heightCm) return '—';
    const height = typeof heightCm === 'string' ? parseFloat(heightCm) : heightCm;
    if (isNaN(height)) return '—';
    
    if (language === 'en') {
      const { feet, inches } = convertCmToFeetInches(height);
      return `${feet}'${inches}"`;
    }
    return `${height} ${String(getTranslationString('heightWeight.cmUnit', 'см'))}`;
  }, [language, convertCmToFeetInches, getTranslationString]);

  // Функция для перевода значений параметров (gender, goal, activityLevel, dietType)
  const translateParameterValue = useCallback((field: string, value: string | undefined): string => {
    if (!value) return '—';
    
    const valueLower = value.toLowerCase();
    
    // Маппинг для пола
    if (field === 'gender') {
      if (valueLower === 'male' || valueLower === 'мужской') {
        return language === 'ru' ? 'мужской' : language === 'kz' ? 'ер' : 'male';
      }
      if (valueLower === 'female' || valueLower === 'женский') {
        return language === 'ru' ? 'женский' : language === 'kz' ? 'әйел' : 'female';
      }
      return value; // Возвращаем как есть, если уже переведено
    }
    
    // Маппинг для цели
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
    
    // Маппинг для уровня активности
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
    
    // Маппинг для типа питания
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
      if (valueLower === 'keto' || valueLower.includes('кето')) {
        return language === 'ru' ? 'кето' : language === 'kz' ? 'кето' : 'keto';
      }
      if (valueLower === 'paleo' || valueLower.includes('палео')) {
        return language === 'ru' ? 'палео' : language === 'kz' ? 'палео' : 'paleo';
      }
      if (valueLower === 'mediterranean' || valueLower.includes('средиземноморск')) {
        return language === 'ru' ? 'средиземноморская' : language === 'kz' ? 'орта теңіздік' : 'mediterranean';
      }
      return value;
    }
    
    return value;
  }, [language]);

  useEffect(() => {
    if (!userProfile && authToken) {
      loadUserProfile();
    }
  }, [userProfile, authToken, loadUserProfile]);



  useEffect(() => {
    fadeAnims.forEach((anim) => anim.setValue(0));
    fadeAnims.forEach((anim, index) => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 450,
        delay: index * 120,
        useNativeDriver: true,
      }).start();
    });
  }, [fadeAnims]);

  // Запускаем анимацию для карточек профиля
  useEffect(() => {
    fadeAnims.forEach((anim) => anim.setValue(0));
    fadeAnims.forEach((anim, index) => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 450,
        delay: index * 120,
        useNativeDriver: true,
      }).start();
    });
  }, [fadeAnims]);

  const getAnimatedStyle = (index: number) => {
    // Безопасный доступ к анимации с fallback
    const anim = fadeAnims[index] || fadeAnims[Math.min(index, fadeAnims.length - 1)];
    if (!anim) {
      console.warn(`⚠️ getAnimatedStyle: нет анимации для индекса ${index}, возвращаю видимый стиль`);
      return { opacity: 1 }; // Если анимации нет, элемент должен быть видимым
    }
    return {
      opacity: anim,
      transform: [
        {
          translateY: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [12, 0],
          }),
        },
      ],
    };
  };

  const userData = {
    name: userProfile?.name || 'Пользователь',
    height: userProfile?.height ? parseInt(userProfile.height, 10) : 0,
    weight: userProfile?.weight ? parseInt(userProfile.weight, 10) : 0,
    targetWeight: userProfile?.targetWeight ? parseInt(userProfile.targetWeight, 10) : 0,
    gender: userProfile?.gender || 'мужской',
    goal: userProfile?.goal || 'не указана',
    activityLevel: userProfile?.activityLevel || 'средняя',
    dietType: userProfile?.dietType || 'смешанное',
  };
  

  const handleOpenWeightModal = () => {
    const displayWeight = language === 'en' 
      ? convertKgToLbs(userData.weight).toString() 
      : userData.weight.toString();
    setNewWeight(displayWeight);
    setShowWeightModal(true);
  };

  const handleUpdateWeight = async () => {
    const inputWeight = parseFloat(newWeight);
    
    // Определяем максимальное значение в зависимости от единиц
    const maxWeight = language === 'en' ? 661 : 300; // 661 lbs ≈ 300 kg
    
    if (!inputWeight || inputWeight <= 0 || inputWeight > maxWeight) {
      Alert.alert(getTranslationString('profile.weightUpdateError', 'Ошибка'), getTranslationString('profile.weightError', 'Неверный вес'));
      return;
    }

    setIsUpdatingWeight(true);

    try {
      // Конвертируем в кг для API если вес в lbs
      const weightForAPI = language === 'en' 
        ? (inputWeight * 0.453592).toFixed(1) 
        : newWeight;
      
      const result = await updateUserProfile({ weight: weightForAPI });

      setIsUpdatingWeight(false);

      if (result.success) {
        const weightInKg = language === 'en' ? inputWeight * 0.453592 : inputWeight;
        const weightDiff = weightInKg - userData.weight;
        const emoji = weightDiff > 0 ? '📈' : weightDiff < 0 ? '📉' : '✓';
        const displayWeight = language === 'en' ? convertKgToLbs(weightInKg) : weightInKg;
        const displayDiff = language === 'en' ? convertKgToLbs(Math.abs(weightDiff)) : Math.abs(weightDiff);
        const diffText = weightDiff !== 0 
          ? `\n${weightDiff > 0 ? '+' : '-'}${displayDiff.toFixed(0)} ${getWeightUnit()}`
          : '';
        
        Alert.alert(
          `${emoji} ${String(t('profile.weightUpdated'))}`,
          `${String(t('profile.newWeight') || 'Новый вес')}: ${Math.round(displayWeight)} ${getWeightUnit()}${diffText}`,
          [{ text: 'OK', onPress: () => setShowWeightModal(false) }]
        );
      } else {
        Alert.alert(getTranslationString('profile.weightUpdateError', 'Ошибка'), result.error || getTranslationString('profile.weightUpdateErrorText', 'Не удалось обновить вес'));
      }
    } catch (error) {
      setIsUpdatingWeight(false);
      Alert.alert(getTranslationString('profile.weightUpdateError', 'Ошибка'), getTranslationString('profile.weightUpdateErrorText', 'Не удалось обновить вес'));
    }
  };




  const handleEditProfile = () => {
    navigation.navigate('EditProfile');
  };

  const handleViewStats = () => {
    // Экран Results удален, функция оставлена для совместимости
    // TODO: Реализовать навигацию на экран статистики если будет создан
  };

  const handleOpenHistory = () => {
    // Экран Results удален, функция оставлена для совместимости
    // TODO: Реализовать навигацию на экран истории если будет создан
  };

  const handleOpenBodyTransform = () => {
    navigation.navigate('BodyTransform', { currentWeight: userData.weight || 70 });
  };

  // Загружаем данные при монтировании - убран запрос workout/progress (эндпоинт не существует)

  // Линейный прогресс по разнице между текущим весом и целью.
  // Берём максимум 10 кг как «полный путь»:
  // - если разница ≥ 10 кг → 0%
  // - если разница = 0 кг (достиг цели) → 100%
  // - например, цель 90, текущий 87 (разница 3 кг) → (10 - 3) / 10 = 0.7 → 70%
  const calculateProgress = () => {
    const current = Number(userData.weight);
    const target = Number(userData.targetWeight);

    if (!current || !target) return 0;

    const diff = Math.abs(current - target);
    const MAX_DIFF = 10; // 10 кг считаем как полный путь

    if (diff === 0) return 100;
    if (diff >= MAX_DIFF) return 0;

    const progress = ((MAX_DIFF - diff) / MAX_DIFF) * 100;
    return Math.max(0, Math.min(100, progress));
  };

  const currentWeight = Number(userData.weight) || 0;
  const targetWeight = Number(userData.targetWeight) || 0;
  const hasWeightData = Boolean(userData.weight && userData.targetWeight);
  const progressPercent = hasWeightData ? calculateProgress() : 0;
  const remaining = hasWeightData ? Math.max(0, Math.abs(currentWeight - targetWeight)) : 0;

  const renderWeightModal = () => {
    const weightDiff = newWeight && !isNaN(parseFloat(newWeight)) && parseFloat(newWeight) !== Number(userData.weight)
      ? parseFloat(newWeight) - Number(userData.weight)
      : 0;
    const isIncrease = weightDiff > 0;
    const isDecrease = weightDiff < 0;
    
    // Определяем пол для градиента кнопки
    const gender = userProfile?.gender || userData.gender || 'мужской';
    const isMale = gender === 'мужской' || gender === 'male';
    const buttonGradientColors: [string, string] = isMale 
      ? ['#F97316', '#EA580C'] // Оранжевый для мужчин
      : ['#EC4899', '#DB2777']; // Розовый для женщин
    
    return (
      <Modal
        visible={showWeightModal}
        transparent
        animationType="fade"
        onRequestClose={() => !isUpdatingWeight && setShowWeightModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => !isUpdatingWeight && setShowWeightModal(false)}
        >
          <TouchableOpacity 
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalContent}>
              {/* Заголовок */}
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{String(getTranslationString('profile.weightModalTitle', 'Обновить вес'))}</Text>
                <Text style={styles.modalSubtitle}>
                  {String(getTranslationString('profile.weightModalSubtitle', 'Текущий вес'))}: {formatWeight(userData.weight)}
                </Text>
              </View>

              {/* Поле ввода веса */}
              <View style={styles.weightInputWrapper}>
                <View style={[
                  styles.weightInputContainer,
                  (isIncrease || isDecrease) && styles.weightInputContainerActive
                ]}>
                  <TextInput
                    style={styles.weightInput}
                    value={newWeight}
                    onChangeText={setNewWeight}
                    keyboardType="decimal-pad"
                    placeholder={String(userData.weight || '0')}
                    placeholderTextColor={COLORS.textLight}
                    editable={!isUpdatingWeight}
                    autoFocus
                    selectTextOnFocus
                  />
                  <Text style={styles.weightUnit}>{getWeightUnit()}</Text>
                </View>
              </View>

              {/* Индикатор изменения */}
              {weightDiff !== 0 && (
                <View style={[
                  styles.weightDiffContainer,
                  isIncrease && styles.weightDiffContainerIncrease,
                  isDecrease && styles.weightDiffContainerDecrease
                ]}>
                  <Text style={styles.weightDiffIcon}>
                    {isIncrease ? '📈' : '📉'}
                  </Text>
                  <Text style={[
                    styles.weightDiffText,
                    isIncrease && styles.weightDiffTextIncrease,
                    isDecrease && styles.weightDiffTextDecrease
                  ]}>
                    {isIncrease ? '+' : ''}{language === 'en' ? convertKgToLbs(Math.abs(weightDiff)) : weightDiff.toFixed(1)} {getWeightUnit()}
                  </Text>
                </View>
              )}

              {/* Кнопки */}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonCancel]}
                  onPress={() => setShowWeightModal(false)}
                  disabled={isUpdatingWeight}
                  activeOpacity={0.7}
                >
                  <Text style={styles.modalButtonTextCancel}>
                    {String(getTranslationString('profile.weightModalCancel', 'Отмена'))}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSave]}
                  onPress={handleUpdateWeight}
                  disabled={isUpdatingWeight || !newWeight || isNaN(parseFloat(newWeight))}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={isUpdatingWeight || !newWeight || isNaN(parseFloat(newWeight))
                      ? ['#9CA3AF', '#6B7280']
                      : buttonGradientColors
                    }
                    style={styles.modalButtonGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <Text style={styles.modalButtonTextSave}>
                      {isUpdatingWeight 
                        ? String(getTranslationString('profile.weightModalSaving', 'Сохранение...'))
                        : String(getTranslationString('profile.weightModalSave', 'Сохранить'))
                      }
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    );
  };


  const handleLogout = async () => {
    Alert.alert(
      getTranslationString('profile.logoutConfirm', 'Выход'),
      getTranslationString('profile.logoutConfirmText', 'Вы уверены, что хотите выйти?'),
      [
        { text: getTranslationString('profile.cancel', 'Отмена'), style: 'cancel' },
        {
          text: getTranslationString('profile.logoutButton', 'Выйти'),
          style: 'destructive',
          onPress: async () => {
            try {
              // Сначала очищаем локальные данные
              await logoutUser();
              // Затем выходим из Clerk
              await signOut();
              // Навигация автоматически переключится на Welcome
              // когда isSignedIn станет false в AppContent
              // Используем reset для очистки истории навигации
              navigation.reset({
                index: 0,
                routes: [{ name: 'Welcome' }],
              });
            } catch (error) {
              console.error('Error signing out:', error);
              Alert.alert('Ошибка', 'Не удалось выйти из аккаунта');
            }
          },
        },
      ]
    );
  };

  const renderProfileHeaderCard = () => (
    <Animated.View style={[styles.profileCard, getAnimatedStyle(0)]}>
      <View style={styles.profileCardMain}>
        <View style={styles.profileAvatarWrapper}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>{userData.name.charAt(0).toUpperCase()}</Text>
          </View>
          <TouchableOpacity style={styles.profileEditButton} onPress={handleEditProfile}>
            <Text style={styles.profileEditIcon}>✎</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.profileCardInfo}>
          <Text style={styles.profileName}>{String(userData.name || '')}</Text>
          <Text style={styles.profileGoal}>{String(getTranslationString('profile.goal', 'Цель'))}: {translateParameterValue('goal', userData.goal)}</Text>
        </View>
      </View>
      <View style={styles.profileCardMeta}>
        <View style={styles.profileChip}>
          <Text style={styles.profileChipDot}>●</Text>
          <Text style={styles.profileChipText}>{String(getTranslationString('profile.stability', 'Стабильность'))}</Text>
        </View>
        <TouchableOpacity onPress={handleViewStats}>
          <Text style={styles.profileLink}>{String(getTranslationString('profile.stats', 'Статистика'))}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderProgressCard = () => (
    <Animated.View style={[styles.progressCard, getAnimatedStyle(1)]}>
      <View style={styles.progressHeader}>
        <View>
          <Text style={styles.progressTitle}>{String(t('profile.weightProgress'))}</Text>
          <Text style={styles.progressSubtitle}>{String(t('profile.weightProgressSubtitle'))}</Text>
        </View>
      </View>

      <View style={styles.progressStatsRow}>
        <View>
          <Text style={styles.progressStatLabel}>{String(t('profile.currentWeight'))}</Text>
          <Text style={styles.progressStatValue}>
            {formatWeight(userData.weight)}
          </Text>
        </View>
        <View style={styles.progressStatCenter}>
          <Text style={styles.progressStatLabel}>{String(t('profile.remaining'))}</Text>
          <Text style={styles.progressStatValue}>
            {remaining > 0 ? formatWeight(remaining) : `0 ${getWeightUnit()}`}
          </Text>
        </View>
        <View style={styles.progressStatRight}>
          <Text style={styles.progressStatLabel}>{String(t('profile.target'))}</Text>
          <Text style={styles.progressStatValue}>
            {formatWeight(userData.targetWeight)}
          </Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
          <LinearGradient
          colors={['#EB6C3E', '#FF8C5A', '#EB6C3E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          style={[styles.progressIndicator, { width: `${progressPercent}%` }]}
        />
      </View>
      <View style={styles.progressTrackLabels}>
        <Text style={styles.progressTrackLabel}>{String(t('profile.start'))}</Text>
        <Text style={styles.progressTrackLabel}>{String(t('profile.target'))}</Text>
      </View>

      <View style={styles.progressButtons}>
        <TouchableOpacity style={styles.primaryButton} onPress={handleOpenWeightModal}>
          <Text style={styles.primaryButtonText}>{String(t('profile.updateWeight'))}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  /* ============================================
   * ЗАКОММЕНТИРОВАНО: Трансформация тела
   * Чтобы включить - раскомментируйте функцию ниже
   * и строку {renderBodyTransformCard()} в renderProfileContent
   * ============================================ */
  
  // const renderBodyTransformCard = () => (
  //   <TouchableOpacity onPress={handleOpenBodyTransform} activeOpacity={0.7}>
  //     <Animated.View style={[styles.bodyCard, getAnimatedStyle(2)]}>
  //       <View style={styles.bodyCardInfo}>
  //         <View style={styles.bodyIcon}>
  //           <Text style={styles.bodyIconText}>✨</Text>
  //   </View>
  //         <View style={{ flex: 1 }}>
  //           <Text style={styles.bodyTitle}>{t('profile.bodyTransform')}</Text>
  //           <Text style={styles.bodySubtitle}>{t('profile.bodyTransformSubtitle')}</Text>
  //         </View>
  //       </View>
  //       <View style={styles.roundButton}>
  //         <Text style={styles.roundButtonText}>›</Text>
  //       </View>
  //     </Animated.View>
  //   </TouchableOpacity>
  // );

  const renderParametersCard = () => (
    <Animated.View style={[styles.parametersCard, getAnimatedStyle(3)]}>
      <View style={styles.parametersHeader}>
        <Text style={styles.parametersTitle}>{String(t('profile.parameters'))}</Text>
        <View style={styles.parametersHeaderRight}>
          <TouchableOpacity 
            style={styles.languageButton}
            onPress={() => setShowLanguageModal(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.languageFlag}>
              {language === 'ru' ? '🇷🇺' : language === 'en' ? '🇺🇸' : '🇰🇿'}
            </Text>
            <Text style={styles.languageArrow}>⌄</Text>
          </TouchableOpacity>
          <Text style={styles.parametersTag}>{String(t('profile.personalData'))}</Text>
        </View>
      </View>
      <View style={styles.parametersBox}>
        {[
          { label: getTranslationString('profile.height'), value: formatHeight(userData.height) },
          { label: getTranslationString('profile.gender'), value: translateParameterValue('gender', userData.gender) },
          { label: getTranslationString('profile.goal'), value: translateParameterValue('goal', userData.goal) },
          { label: getTranslationString('profile.activity'), value: translateParameterValue('activityLevel', userData.activityLevel) },
          { label: getTranslationString('profile.nutrition'), value: translateParameterValue('dietType', userData.dietType) },
        ].map((item, index, array) => (
          <View
            key={item.label || index}
            style={[
              styles.parameterRow,
              index !== array.length - 1 && styles.parameterDivider,
            ]}
          >
            <Text style={styles.parameterLabel}>{String(item.label || '—')}</Text>
            <Text style={styles.parameterValue}>{String(item.value || '—')}</Text>
          </View>
        ))}
      </View>
      <TouchableOpacity style={styles.parametersButton} onPress={handleEditProfile}>
        <Text style={styles.parametersButtonText}>{String(t('profile.editData'))}</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderLogoutCard = () => (
    <Animated.View style={[styles.logoutWrapper, getAnimatedStyle(5)]}>
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>{String(t('profile.logout'))}</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderProfileContent = () => (
    <>
      {renderProfileHeaderCard()}
      {renderProgressCard()}
      {/* {renderBodyTransformCard()} Раскомментируйте для включения трансформации тела */}
      {renderParametersCard()}
      {renderLogoutCard()}
    </>
  );

  if (isLoadingProfile && !userProfile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>{String(t('profile.loadingProfile'))}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Определяем цвет уведомления в зависимости от пола
  const gender = userProfile?.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  const notificationColor = isMale ? '#FF6B35' : '#EC4899';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.shell}>
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentArea}
        >
          {renderProfileContent()}
        </ScrollView>

        <View style={styles.homeIndicatorArea}>
          <View style={styles.homeIndicator} />
        </View>
            </View>

      {renderWeightModal()}
      
      {/* Модальное окно выбора языка */}
      <Modal
        visible={showLanguageModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.languageHeader}>
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Text style={styles.modalTitle}>{String(t('language.select') || '')}</Text>
                <Text style={styles.modalSubtitleSmall}>{String(t('profile.languageSubtitle') || 'Выберите комфортный язык интерфейса')}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.languageOption,
                language === 'ru' && styles.languageOptionActive,
              ]}
              onPress={async () => {
                await setLanguage('ru');
                setShowLanguageModal(false);
              }}
              activeOpacity={0.9}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇷🇺</Text>
                <Text style={[
                  styles.languageOptionText,
                  language === 'ru' && styles.languageOptionTextActive,
                ]}>
                  {String(getTranslationString('language.russian', 'Русский'))}
                </Text>
              </View>
              {language === 'ru' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.languageOption,
                language === 'en' && styles.languageOptionActive,
              ]}
              onPress={async () => {
                await setLanguage('en');
                setShowLanguageModal(false);
              }}
              activeOpacity={0.9}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇬🇧</Text>
                <Text style={[
                  styles.languageOptionText,
                  language === 'en' && styles.languageOptionTextActive,
                ]}>
                  {String(getTranslationString('language.english', 'English'))}
                </Text>
              </View>
              {language === 'en' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.languageOption,
                language === 'kz' && styles.languageOptionActive,
              ]}
              onPress={async () => {
                await setLanguage('kz');
                setShowLanguageModal(false);
              }}
              activeOpacity={0.9}
            >
              <View style={styles.languageOptionLeft}>
                <Text style={styles.languageFlag}>🇰🇿</Text>
                <Text style={[
                  styles.languageOptionText,
                  language === 'kz' && styles.languageOptionTextActive,
                ]}>
                  {String(getTranslationString('language.kazakh', 'Қазақша'))}
                </Text>
              </View>
              {language === 'kz' && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowLanguageModal(false)}
              activeOpacity={0.9}
            >
              <Text style={styles.modalCloseButtonText}>{t('profile.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  shell: {
    flex: 1,
    marginHorizontal: 0,
    marginVertical: 0,
    borderRadius: 0,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 6,
    overflow: 'hidden',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  statusTime: {
    fontSize: 13,
    fontWeight: '600',
    color: '#414D54',
  },
  statusIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#414D54',
  },
  statusSignal: {
    width: 16,
    height: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#414D54',
    opacity: 0.5,
  },
  topBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  topTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: '#414D54',
  },
  topSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: 'rgba(65,77,84,0.65)',
  },
  topButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  topButtonText: {
    fontSize: 18,
    color: '#EB6C3E',
    fontWeight: '600',
  },
  segmentWrapper: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(65,77,84,0.07)',
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 12,
  },
  segmentPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#414D54',
  },
  segmentTextInactive: {
    color: 'rgba(65,77,84,0.5)',
  },
  contentArea: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    gap: 18,
  },
  homeIndicatorArea: {
    alignItems: 'center',
    paddingBottom: 16,
    paddingTop: 6,
  },
  homeIndicator: {
    width: 120,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(65,77,84,0.2)',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textLight,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  profileCardMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileAvatarWrapper: {
    marginRight: 14,
  },
  profileAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#414D54',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileEditButton: {
    position: 'absolute',
    bottom: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  profileEditIcon: {
    fontSize: 12,
    color: 'rgba(65,77,84,0.7)',
  },
  profileAvatarText: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileCardInfo: {
    flex: 1,
    marginLeft: 14,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#414D54',
  },
  profileGoal: {
    marginTop: 2,
    fontSize: 13,
    color: 'rgba(65,77,84,0.6)',
  },
  profileCardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(65,77,84,0.12)',
  },
  profileChipDot: {
    color: COLORS.primary,
    marginRight: 4,
  },
  profileChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  profileLink: {
    fontSize: 12,
    fontWeight: '600',
    color: '#414D54',
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  progressTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#414D54',
  },
  progressSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: 'rgba(65,77,84,0.65)',
  },
  progressTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressTagIcon: {
    fontSize: 12,
    color: '#EB6C3E',
  },
  progressTagText: {
    fontSize: 11,
    color: 'rgba(65,77,84,0.7)',
  },
  progressStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressStatLabel: {
    fontSize: 11,
    color: 'rgba(65,77,84,0.55)',
  },
  progressStatCenter: {
    alignItems: 'center',
    flex: 1,
  },
  progressStatRight: {
    alignItems: 'flex-end',
  },
  progressStatValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#414D54',
    marginTop: 2,
  },
  progressTrack: {
    height: 10,
    backgroundColor: 'rgba(235,108,62,0.15)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressIndicator: {
    height: '100%',
    borderRadius: 999,
  },
  progressTrackLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressTrackLabel: {
    fontSize: 11,
    color: 'rgba(65,77,84,0.6)',
  },
  progressButtons: {
    flexDirection: 'row',
  },
  primaryButton: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#414D54',
    fontWeight: '600',
  },
  bodyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  bodyCardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  bodyIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(235,108,62,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyIconText: {
    fontSize: 20,
  },
  bodyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#414D54',
  },
  bodySubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: 'rgba(65,77,84,0.65)',
  },
  roundButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  roundButtonText: {
    fontSize: 18,
    color: '#EB6C3E',
  },
  parametersCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  parametersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  parametersHeaderRight: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(65,77,84,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.12)',
  },
  languageArrow: {
    fontSize: 12,
    color: 'rgba(65,77,84,0.6)',
    fontWeight: '600',
  },
  parametersTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#414D54',
  },
  parametersTag: {
    fontSize: 12,
    color: '#EB6C3E',
    fontWeight: '600',
  },
  parametersBox: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.1)',
    backgroundColor: 'rgba(65,77,84,0.035)',
    overflow: 'hidden',
  },
  parameterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  parameterDivider: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(65,77,84,0.12)',
  },
  parameterLabel: {
    fontSize: 13,
    color: 'rgba(65,77,84,0.7)',
  },
  parameterValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#414D54',
  },
  parametersButton: {
    marginTop: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  parametersButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EB6C3E',
  },
  logoutWrapper: {
    paddingTop: 4,
  },
  logoutButton: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    backgroundColor: 'rgba(65,77,84,0.08)',
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#414D54',
  },
  friendsHeading: {
    marginBottom: 8,
  },
  friendsHeadingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#414D54',
  },
  friendsHeadingSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: 'rgba(65,77,84,0.65)',
  },
  friendInviteLink: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(235,108,62,0.2)',
  },
  friendInviteLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EB6C3E',
  },
  friendCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 12,
    marginTop: 16,
    marginBottom: 0,
    marginHorizontal: 0,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  friendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  friendAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(65,77,84,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#414D54',
  },
  friendName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#414D54',
  },
  friendGoal: {
    fontSize: 12,
    color: 'rgba(65,77,84,0.65)',
  },
  friendTrend: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EB6C3E',
  },
  friendTrendCaption: {
    fontSize: 11,
    color: 'rgba(65,77,84,0.65)',
  },
  friendStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  friendStatsText: {
    fontSize: 12,
    color: 'rgba(65,77,84,0.7)',
  },
  friendProgressPercent: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EB6C3E',
  },
  friendProgressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(235,108,62,0.15)',
    overflow: 'hidden',
  },
  friendProgressIndicator: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#EB6C3E',
  },
  friendActivityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  friendActivityBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  friendActivityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EB6C3E',
  },
  friendActivityDotDark: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#414D54',
  },
  friendActivityText: {
    fontSize: 12,
    color: 'rgba(65,77,84,0.65)',
  },
  inviteCard: {
    backgroundColor: '#F6F8FB',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.12)',
    marginTop: 8,
    marginBottom: 4,
    gap: 14,
  },
  inviteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inviteTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  inviteSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: 'rgba(65,77,84,0.65)',
  },
  referralCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  referralCodeBox: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.1)',
  },
  referralCodeLabel: {
    fontSize: 11,
    color: 'rgba(65,77,84,0.6)',
    marginBottom: 4,
  },
  referralCodeValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  referralCodeValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    flex: 1,
  },
  copyIconButton: {
    padding: 4,
    marginLeft: 8,
  },
  shareButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    backgroundColor: '#FFFFFF',
  },
  referralInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  referralInput: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.15)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    color: COLORS.text,
  },
  acceptButton: {
    flex: 0,
    paddingHorizontal: 18,
  },
  inviteStatus: {
    fontSize: 12,
    color: COLORS.primary,
  },
  skeletonContainer: {
    gap: 16,
  },
  friendCardSkeleton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.08)',
    marginTop: 16,
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  skeletonActivity: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  loadingFriends: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 8,
  },
  loadingFriendsText: {
    color: COLORS.textLight,
    fontSize: 13,
  },
  emptyState: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.08)',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  emptySubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: 'rgba(65,77,84,0.65)',
    textAlign: 'center',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 28,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 15,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)',
  },
  modalHeader: {
    alignItems: 'center',
    width: '100%',
    marginBottom: 28,
  },
  modalTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  modalSubtitle: {
    fontSize: 15,
    color: 'rgba(65,77,84,0.65)',
    textAlign: 'center',
    lineHeight: 22,
  },
  modalSubtitleSmall: {
    fontSize: 13.5,
    color: COLORS.textLight,
  },
  weightInputWrapper: {
    width: '100%',
    marginBottom: 20,
  },
  weightInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderWidth: 2,
    borderColor: 'rgba(148,163,184,0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  weightInputContainerActive: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
    shadowColor: '#10B981',
    shadowOpacity: 0.15,
  },
  weightInput: {
    fontSize: 42,
    fontWeight: '900',
    color: COLORS.text,
    minWidth: 120,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  weightUnit: {
    fontSize: 22,
    fontWeight: '700',
    color: 'rgba(65,77,84,0.6)',
    marginLeft: 12,
    letterSpacing: -0.2,
  },
  weightDiffContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 24,
    gap: 8,
  },
  weightDiffContainerIncrease: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.2)',
  },
  weightDiffContainerDecrease: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  weightDiffIcon: {
    fontSize: 20,
  },
  weightDiffText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  weightDiffTextIncrease: {
    color: '#10B981',
  },
  weightDiffTextDecrease: {
    color: '#EF4444',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
  },
  modalButtonCancel: {
    backgroundColor: '#F5F6F9',
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
  modalButtonSave: {
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  modalButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonTextCancel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.2,
  },
  modalButtonTextSave: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  languageHeader: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  languageIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#F5F6F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#EEF1F5',
  },
  languageIconText: {
    fontSize: 26,
  },
  languageOption: {
    width: '100%',
    marginBottom: 12,
    borderRadius: 18,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#EEF1F5',
    backgroundColor: '#F9FAFB',
  },
  languageOptionActive: {
    borderColor: '#F3CAB7',
    backgroundColor: '#FFF2EA',
    shadowColor: '#EB6C3E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  languageOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageFlag: {
    fontSize: 22,
  },
  checkmark: {
    fontSize: 18,
    color: '#EB6C3E',
    fontWeight: '700',
  },
  languageOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  languageOptionTextActive: {
    color: COLORS.primary,
  },
  modalCloseButton: {
    marginTop: 10,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#F5F6F9',
    width: '100%',
  },
  modalCloseButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  copyNotification: {
    position: 'absolute',
    top: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
    pointerEvents: 'none',
  },
  copyNotificationContent: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  copyNotificationText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});

export default ProfileScreen;


