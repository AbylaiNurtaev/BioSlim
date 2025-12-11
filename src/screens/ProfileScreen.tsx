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
import { apiService, FriendData, ReferralLinkResponse, WorkoutProgress } from '../services/api';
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

  const [activeTab, setActiveTab] = useState<'profile' | 'friends'>('profile');
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [isUpdatingWeight, setIsUpdatingWeight] = useState(false);
  const fadeAnims = useMemo(() => Array.from({ length: 10 }, () => new Animated.Value(0)), []);
  const tabAnim = useRef(new Animated.Value(0)).current;
  const [segmentWidth, setSegmentWidth] = useState(0);
  const [friends, setFriends] = useState<FriendData[]>([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [friendsLoaded, setFriendsLoaded] = useState(false); // Флаг кэширования
  const [referralInfo, setReferralInfo] = useState<ReferralLinkResponse | null>(null);
  const [isLoadingReferral, setIsLoadingReferral] = useState(false);
  const [referralLoaded, setReferralLoaded] = useState(false); // Флаг кэширования
  const [inviteCode, setInviteCode] = useState('');
  const [isAcceptingInvite, setIsAcceptingInvite] = useState(false);
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);
  const [workoutProgress, setWorkoutProgress] = useState<WorkoutProgress | null>(null);
  const [isProgressLoading, setIsProgressLoading] = useState(false);
  const [showCopyNotification, setShowCopyNotification] = useState(false);
  const copyNotificationAnim = useRef(new Animated.Value(0)).current;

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
  }, [activeTab, fadeAnims]);

  // Запускаем анимацию когда друзья загружаются
  useEffect(() => {
    if (activeTab === 'friends' && friends.length > 0 && !isLoadingFriends) {
      console.log('🎬 Запускаю анимацию для друзей, количество:', friends.length);
      // Сбрасываем и запускаем анимацию заново для всех элементов
      fadeAnims.forEach((anim) => anim.setValue(0));
      fadeAnims.forEach((anim, index) => {
        Animated.timing(anim, {
          toValue: 1,
          duration: 450,
          delay: index * 120,
          useNativeDriver: true,
        }).start();
      });
    }
  }, [friends.length, activeTab, isLoadingFriends, fadeAnims]);

  useEffect(() => {
    Animated.timing(tabAnim, {
      toValue: activeTab === 'profile' ? 0 : 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [activeTab, tabAnim]);

  // Загружаем друзей только один раз при монтировании (кэширование)
  useEffect(() => {
    if (authToken && !friendsLoaded) {
      fetchFriends();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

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

  const pillStyle =
    segmentWidth > 0
      ? {
          width: segmentWidth / 2 - 8,
          transform: [
            {
              translateX: tabAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [4, segmentWidth / 2 + 2],
              }),
            },
          ],
        }
      : { width: '50%' as const };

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

  const referralLink = referralInfo?.link || referralInfo?.url || 'https://bioslim.app';
  // Извлекаем код из ссылки, если он не пришел отдельно
  const referralCode = referralInfo?.code || (referralLink.includes('/invite/') 
    ? referralLink.split('/invite/')[1]?.split('?')[0] || ''
    : '');
  
  // Логирование для отладки
  useEffect(() => {
    if (referralInfo) {
      console.log('Referral info:', referralInfo);
      console.log('Referral link:', referralLink);
      console.log('Referral code:', referralCode);
    }
  }, [referralInfo, referralLink, referralCode]);

  const handleShareLink = async () => {
    try {
      const shareText = `${t('profile.shareMessage')}\n\n${referralLink}`;
      await Share.share({
        message: shareText,
      });
    } catch (error) {
      console.log(error);
    }
  };

  const handleOpenWeightModal = () => {
    setNewWeight(userData.weight.toString());
    setShowWeightModal(true);
  };

  const handleUpdateWeight = async () => {
    const weight = parseFloat(newWeight);
    
    if (!weight || weight <= 0 || weight > 300) {
      Alert.alert(t('profile.weightUpdateError'), t('profile.weightError'));
      return;
    }

    setIsUpdatingWeight(true);

    try {
      const result = await updateUserProfile({ weight: newWeight });

      setIsUpdatingWeight(false);

      if (result.success) {
        const weightDiff = weight - userData.weight;
        const emoji = weightDiff > 0 ? '📈' : weightDiff < 0 ? '📉' : '✓';
        const diffText = weightDiff !== 0 
          ? `\n${weightDiff > 0 ? '+' : ''}${weightDiff.toFixed(1)} кг`
          : '';
        
        Alert.alert(
          `${emoji} ${t('profile.weightUpdated')}`,
          `Новый вес: ${weight} кг${diffText}`,
          [{ text: 'OK', onPress: () => setShowWeightModal(false) }]
        );
      } else {
        Alert.alert(t('profile.weightUpdateError'), result.error || t('profile.weightUpdateErrorText'));
      }
    } catch (error) {
      setIsUpdatingWeight(false);
      Alert.alert(t('profile.weightUpdateError'), t('profile.weightUpdateErrorText'));
    }
  };

  const parseFriendProgress = (progress: FriendData['planProgress']) => {
    if (!progress) {
      return { completed: 0, total: 0 };
    }

    if (typeof progress === 'string') {
      const parts = progress.split(/[\\/]/).map((value) => Number(value.trim()));
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        return { completed: parts[0], total: parts[1] };
      }
      return { completed: 0, total: 0 };
    }

    return {
      completed: Number(progress.completed) || 0,
      total: Number(progress.total) || 0,
    };
  };

  const fetchFriends = useCallback(async (force = false) => {
    if (!authToken) return;

    // Если уже загружено и не принудительная загрузка - пропускаем (кэширование)
    if (friendsLoaded && !force) {
      return;
    }

    setIsLoadingFriends(true);
    setFriendsError(null);

    try {
      const response = await apiService.getFriends(authToken);

      if (response.success) {
        const friendsData = response.data || [];
        setFriends(friendsData);
        setFriendsLoaded(true); // Помечаем как загруженное
      } else {
        setFriendsError(response.error || 'Не удалось загрузить друзей');
      }
    } catch (error: any) {
      setFriendsError(error?.message || 'Не удалось загрузить друзей');
    } finally {
      setIsLoadingFriends(false);
    }
  }, [authToken, friendsLoaded]);

  const fetchReferralLink = useCallback(async (force = false) => {
    if (!authToken) return;

    // Если уже загружено и не принудительная загрузка - пропускаем (кэширование)
    if (referralLoaded && !force) {
      return;
    }

    setIsLoadingReferral(true);
    try {
      const response = await apiService.getFriendsReferralLink(authToken);
      if (response.success) {
        setReferralInfo(response.data || null);
        setReferralLoaded(true); // Помечаем как загруженное
      } else {
        setReferralInfo(null);
      }
    } catch (error) {
      // Игнорируем ошибки
    } finally {
      setIsLoadingReferral(false);
    }
  }, [authToken, referralLoaded]);

  const fetchWorkoutProgress = useCallback(async () => {
    if (!authToken) return;
    setIsProgressLoading(true);

    try {
      const response = await apiService.getWorkoutProgress(authToken);
      if (response.success && response.data) {
        setWorkoutProgress(response.data);
      } else {
        // Эндпоинт может не существовать - это нормально, просто не показываем прогресс
        setWorkoutProgress(null);
      }
    } catch (error) {
      // Тихая обработка ошибки - эндпоинт может не существовать
      setWorkoutProgress(null);
    } finally {
      setIsProgressLoading(false);
    }
  }, [authToken]);

  const handleAcceptInvite = async () => {
    if (!inviteCode.trim()) {
      Alert.alert(t('profile.enterCode'), t('profile.enterCodeText'));
      return;
    }
    if (!authToken) return;

    setIsAcceptingInvite(true);
    setInviteStatus(null);

    try {
      const response = await apiService.acceptFriendInvite(authToken, inviteCode.trim());

      if (response.success) {
        setInviteStatus(t('profile.inviteSuccess'));
        setInviteCode('');
        
        // Обновляем список друзей с небольшой задержкой, чтобы сервер успел обработать
        // Используем force=true для принудительного обновления
        setTimeout(() => {
          fetchFriends(true);
        }, 300);
        
        // Очищаем статус через 3 секунды
        setTimeout(() => {
          setInviteStatus(null);
        }, 3000);
      } else {
        setInviteStatus(response.error || t('profile.inviteError'));
      }
    } catch (error: any) {
      setInviteStatus(error?.message || t('profile.inviteError'));
    } finally {
      setIsAcceptingInvite(false);
    }
  };

  const handleCopyReferral = async () => {
    if (!referralCode) return;
    
    try {
      // Копируем в буфер обмена
      await Clipboard.setStringAsync(referralCode);
      
      // Показываем уведомление
      setShowCopyNotification(true);
      copyNotificationAnim.setValue(0);
      
      Animated.sequence([
        Animated.spring(copyNotificationAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.delay(2000),
        Animated.timing(copyNotificationAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setShowCopyNotification(false);
      });
    } catch (error) {
      console.error('Failed to copy:', error);
      // Fallback на Alert если Clipboard не доступен
      Alert.alert(t('profile.codeCopied'), `${t('profile.codeCopiedText')}: ${referralCode}`);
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

  // Загружаем данные только один раз при монтировании (кэширование)
  useEffect(() => {
    if (authToken) {
      if (!friendsLoaded) {
        fetchFriends();
      }
      if (!referralLoaded) {
        fetchReferralLink();
      }
      fetchWorkoutProgress();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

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
  const planProgressLabel =
    workoutProgress && workoutProgress.total
      ? `${workoutProgress.completed}/${workoutProgress.total}`
      : '—';

  const renderWeightModal = () => (
    <Modal
      visible={showWeightModal}
      transparent
      animationType="fade"
      onRequestClose={() => !isUpdatingWeight && setShowWeightModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalEmoji}>⚖️</Text>
          <Text style={styles.modalTitle}>{t('profile.weightModalTitle')}</Text>
          <Text style={styles.modalSubtitle}>
            {t('profile.weightModalSubtitle')}: {userData.weight} {t('profile.weightUnit')}
          </Text>

          <View style={styles.weightInputContainer}>
            <TextInput
              style={styles.weightInput}
              value={newWeight}
              onChangeText={setNewWeight}
              keyboardType="decimal-pad"
              placeholder="0.0"
              placeholderTextColor={COLORS.textLight}
              editable={!isUpdatingWeight}
              autoFocus
              selectTextOnFocus
            />
            <Text style={styles.weightUnit}>{t('profile.weightUnit')}</Text>
          </View>

          {newWeight && parseFloat(newWeight) !== Number(userData.weight) && (
            <View style={styles.weightDiffContainer}>
              <Text style={styles.weightDiffText}>
                {parseFloat(newWeight) > Number(userData.weight) ? '📈 +' : '📉 '}
                {Math.abs(parseFloat(newWeight) - Number(userData.weight)).toFixed(1)} {t('profile.weightUnit')}
              </Text>
            </View>
          )}

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonCancel]}
              onPress={() => setShowWeightModal(false)}
              disabled={isUpdatingWeight}
            >
              <Text style={styles.modalButtonTextCancel}>{t('profile.weightModalCancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonSave]}
              onPress={handleUpdateWeight}
              disabled={isUpdatingWeight}
            >
              <LinearGradient
                colors={isUpdatingWeight ? ['#9CA3AF', '#6B7280'] : ['#10B981', '#059669']}
                style={styles.modalButtonGradient}
              >
                <Text style={styles.modalButtonTextSave}>
                  {isUpdatingWeight ? t('profile.weightModalSaving') : t('profile.weightModalSave')}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );


  const handleLogout = async () => {
    Alert.alert(
      t('profile.logoutConfirm'),
      t('profile.logoutConfirmText'),
      [
        { text: t('profile.cancel'), style: 'cancel' },
        {
          text: t('profile.logoutButton'),
          style: 'destructive',
          onPress: async () => {
            try {
              // Выход из Clerk
              await signOut();
              // Также очищаем локальные данные если нужно
              await logoutUser();
              // Навигация автоматически переключится на OnboardingStack
              // когда isSignedIn станет false в AppContent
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
          <Text style={styles.profileName}>{userData.name}</Text>
          <Text style={styles.profileGoal}>{t('profile.goal')}: {userData.goal}</Text>
        </View>
      </View>
      <View style={styles.profileCardMeta}>
        <View style={styles.profileChip}>
          <Text style={styles.profileChipDot}>●</Text>
          <Text style={styles.profileChipText}>{t('profile.stability')}</Text>
        </View>
        <TouchableOpacity onPress={handleViewStats}>
          <Text style={styles.profileLink}>{t('profile.stats')}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderProgressCard = () => (
    <Animated.View style={[styles.progressCard, getAnimatedStyle(1)]}>
      <View style={styles.progressHeader}>
        <View>
          <Text style={styles.progressTitle}>{t('profile.weightProgress')}</Text>
          <Text style={styles.progressSubtitle}>{t('profile.weightProgressSubtitle')}</Text>
        </View>
      </View>

      <View style={styles.progressStatsRow}>
        <View>
          <Text style={styles.progressStatLabel}>{t('profile.currentWeight')}</Text>
          <Text style={styles.progressStatValue}>{userData.weight || '—'} кг</Text>
        </View>
        <View style={styles.progressStatCenter}>
          <Text style={styles.progressStatLabel}>{t('profile.remaining')}</Text>
          <Text style={styles.progressStatValue}>
            {remaining > 0 ? `${remaining.toFixed(1)} кг` : '0 кг'}
          </Text>
        </View>
        <View style={styles.progressStatRight}>
          <Text style={styles.progressStatLabel}>{t('profile.target')}</Text>
          <Text style={styles.progressStatValue}>{userData.targetWeight || '—'} кг</Text>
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
        <Text style={styles.progressTrackLabel}>{t('profile.start')}</Text>
        <Text style={styles.progressTrackLabel}>{t('profile.target')}</Text>
      </View>

      <View style={styles.progressButtons}>
        <TouchableOpacity style={styles.primaryButton} onPress={handleOpenWeightModal}>
          <Text style={styles.primaryButtonText}>{t('profile.updateWeight')}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderBodyTransformCard = () => (
    <TouchableOpacity onPress={handleOpenBodyTransform} activeOpacity={0.7}>
      <Animated.View style={[styles.bodyCard, getAnimatedStyle(2)]}>
        <View style={styles.bodyCardInfo}>
          <View style={styles.bodyIcon}>
            <Text style={styles.bodyIconText}>✨</Text>
    </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bodyTitle}>{t('profile.bodyTransform')}</Text>
            <Text style={styles.bodySubtitle}>{t('profile.bodyTransformSubtitle')}</Text>
          </View>
        </View>
        <View style={styles.roundButton}>
          <Text style={styles.roundButtonText}>›</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );

  const renderParametersCard = () => (
    <Animated.View style={[styles.parametersCard, getAnimatedStyle(3)]}>
      <View style={styles.parametersHeader}>
        <Text style={styles.parametersTitle}>{t('profile.parameters')}</Text>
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
          <Text style={styles.parametersTag}>{t('profile.personalData')}</Text>
        </View>
      </View>
      <View style={styles.parametersBox}>
        {[
          { label: t('profile.height'), value: `${userData.height || '—'} см` },
          { label: t('profile.gender'), value: userData.gender },
          { label: t('profile.goal'), value: userData.goal },
          { label: t('profile.activity'), value: userData.activityLevel },
          { label: t('profile.nutrition'), value: userData.dietType },
        ].map((item, index, array) => (
          <View
            key={item.label}
            style={[
              styles.parameterRow,
              index !== array.length - 1 && styles.parameterDivider,
            ]}
          >
            <Text style={styles.parameterLabel}>{item.label}</Text>
            <Text style={styles.parameterValue}>{item.value}</Text>
        </View>
        ))}
      </View>
      <TouchableOpacity style={styles.parametersButton} onPress={handleEditProfile}>
        <Text style={styles.parametersButtonText}>{t('profile.editData')}</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderLogoutCard = () => (
    <Animated.View style={[styles.logoutWrapper, getAnimatedStyle(4)]}>
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>{t('profile.logout')}</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderFriendCard = (friend: FriendData, index: number) => {
    try {
      if (!friend || !friend.name) {
        return null;
      }
      
      const initials = friend.name?.trim()?.charAt(0)?.toUpperCase() || '•';
      const progress = parseFriendProgress(friend.planProgress);
      const planProgressPercent =
        progress.total > 0 ? Math.min(100, (progress.completed / progress.total) * 100) : 0;
      
      // Расчет прогресс-бара веса на основе targetWeight
      const calculateWeightProgress = () => {
        const current = friend.currentWeight;
        const target = friend.targetWeight;
        
        if (!current || !target || current === target) return 0;
        
        const diff = Math.abs(current - target);
        
        // Для расчета прогресса используем разницу между текущим и целевым весом
        // Предполагаем, что начальный вес был дальше от цели
        const initialDiff = diff * 1.5; // Примерная оценка начального состояния
        const currentDiff = diff;
        const weightProgress = initialDiff > 0 ? ((initialDiff - currentDiff) / initialDiff) * 100 : 0;
        
        return Math.max(0, Math.min(100, weightProgress));
      };
      
      const weightProgressPercent = friend.currentWeight && friend.targetWeight 
        ? calculateWeightProgress() 
        : 0;
      
      const caloriesLabel = friend.caloriesPerDay
        ? `${friend.caloriesPerDay} ${t('profile.caloriesPerDay')}`
        : t('profile.caloriesByPlan');

      const friendKey = friend.id || `${friend.name}-${index}`;

      // Для друзей используем обычный View, чтобы они были сразу видны
      // Анимация может скрывать элементы, если не запущена
      return (
        <View key={friendKey} style={styles.friendCard}>
        <View style={styles.friendHeader}>
          <View style={styles.friendAvatar}>
            <Text style={styles.friendAvatarText}>{initials}</Text>
        </View>
          <View style={{ flex: 1 }}>
          <Text style={styles.friendName}>{friend.name}</Text>
            <Text style={styles.friendGoal}>{t('profile.goal')}: {friend.goal}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.friendTrend}>
              {progress.total ? `${progress.completed}/${progress.total}` : '—'}
            </Text>
            <Text style={styles.friendTrendCaption}>{t('profile.planProgress')}</Text>
        </View>
      </View>

        <View style={styles.friendStatsRow}>
          <Text style={styles.friendStatsText}>
            {t('profile.currentWeightLabel')}: {friend.currentWeight ? `${friend.currentWeight} кг` : '—'}
            {friend.targetWeight ? ` → ${friend.targetWeight} кг` : ''}
          </Text>
          <Text style={styles.friendProgressPercent}>
            {weightProgressPercent > 0 ? Math.round(weightProgressPercent) : planProgressPercent > 0 ? Math.round(planProgressPercent) : 0}%
          </Text>
        </View>

        <View style={styles.friendProgressTrack}>
          <LinearGradient
            colors={['#EB6C3E', '#FF8C5A', '#EB6C3E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              styles.friendProgressIndicator, 
              { width: `${weightProgressPercent > 0 ? weightProgressPercent : planProgressPercent}%` }
            ]}
          />
        </View>

        <View style={styles.friendActivityRow}>
          <View style={styles.friendActivityBubble}>
            <View style={styles.friendActivityDot} />
            <Text style={styles.friendActivityText}>{caloriesLabel}</Text>
      </View>
          <View style={styles.friendActivityBubble}>
            <View style={styles.friendActivityDotDark} />
            <Text style={styles.friendActivityText}>
              {t('profile.workoutsRemaining')}: {Math.max(progress.total - progress.completed, 0)}
            </Text>
        </View>
      </View>
      </View>
      );
    } catch (error: any) {
      return null;
    }
  };

  const renderReferralCard = () => (
    <Animated.View style={[styles.inviteCard, getAnimatedStyle(1)]}>
      <View style={styles.inviteHeader}>
        <View>
          <Text style={styles.inviteTitle}>{t('profile.inviteFriends')}</Text>
          <Text style={styles.inviteSubtitle}>{t('profile.inviteFriendsSubtitle')}</Text>
        </View>
      </View>

      <View style={styles.referralCodeRow}>
        <View style={styles.referralCodeBox}>
          <Text style={styles.referralCodeLabel}>{t('profile.myCode')}</Text>
          <View style={styles.referralCodeValueRow}>
            <Text style={styles.referralCodeValue}>
              {isLoadingReferral ? '...' : referralCode || '—'}
            </Text>
            <TouchableOpacity
              style={styles.copyIconButton}
              onPress={handleCopyReferral}
              disabled={!referralCode || isLoadingReferral}
              activeOpacity={0.7}
            >
              <Copy size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShareLink}
          disabled={isLoadingReferral}
          activeOpacity={0.7}
        >
          <Share2 size={18} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.referralInputRow}>
        <TextInput
          style={styles.referralInput}
          placeholder={t('profile.friendCode')}
          placeholderTextColor="rgba(65,77,84,0.5)"
          value={inviteCode}
          onChangeText={setInviteCode}
        />
        <TouchableOpacity
          style={[styles.primaryButton, styles.acceptButton]}
          onPress={handleAcceptInvite}
          disabled={isAcceptingInvite}
        >
          <Text style={styles.primaryButtonText}>{isAcceptingInvite ? t('profile.accepting') : t('profile.accept')}</Text>
        </TouchableOpacity>
        </View>

      {inviteStatus ? <Text style={styles.inviteStatus}>{inviteStatus}</Text> : null}
    </Animated.View>
  );

  const renderProfileContent = () => (
    <>
      {renderProfileHeaderCard()}
      {renderProgressCard()}
      {renderBodyTransformCard()}
      {renderParametersCard()}
      {renderLogoutCard()}
    </>
  );

  const renderFriendsContent = () => (
    <>
      <Animated.View style={[styles.friendsHeading, getAnimatedStyle(0)]}>
        <View>
          <Text style={styles.friendsHeadingTitle}>{t('profile.friendsProgress')}</Text>
          <Text style={styles.friendsHeadingSubtitle}>
            {t('profile.friendsProgressSubtitle')}
          </Text>
        </View>
      </Animated.View>
      {renderReferralCard()}
      {friendsError ? <Text style={styles.errorText}>{friendsError}</Text> : null}
      {isLoadingFriends ? (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.friendCardSkeleton}>
              <View style={styles.skeletonHeader}>
                <SkeletonLoader width={40} height={40} borderRadius={20} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <SkeletonLoader width="60%" height={16} borderRadius={8} style={{ marginBottom: 8 }} />
                  <SkeletonLoader width="40%" height={12} borderRadius={6} />
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <SkeletonLoader width={50} height={14} borderRadius={6} style={{ marginBottom: 4 }} />
                  <SkeletonLoader width={70} height={11} borderRadius={5} />
                </View>
              </View>
              <View style={styles.skeletonStats}>
                <SkeletonLoader width="50%" height={14} borderRadius={6} />
                <SkeletonLoader width={40} height={14} borderRadius={6} />
              </View>
              <SkeletonLoader width="100%" height={8} borderRadius={4} style={{ marginTop: 12 }} />
              <View style={styles.skeletonActivity}>
                <SkeletonLoader width={120} height={24} borderRadius={12} />
                <SkeletonLoader width={140} height={24} borderRadius={12} />
              </View>
            </View>
          ))}
        </View>
      ) : friendsError ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{t('profile.loadingError')}</Text>
          <Text style={styles.emptySubtitle}>{friendsError}</Text>
        </View>
      ) : Array.isArray(friends) && friends.length > 0 ? (
        friends.map((friend, index) => {
          if (!friend) return null;
          return renderFriendCard(friend, index + 2);
        }).filter(Boolean)
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{t('profile.noFriends')}</Text>
          <Text style={styles.emptySubtitle}>{t('profile.noFriendsSubtitle')}</Text>
        </View>
      )}
    </>
  );

  if (isLoadingProfile && !userProfile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>{t('profile.loadingProfile')}</Text>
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
        <View
          style={styles.segmentWrapper}
          onLayout={(event) => setSegmentWidth(event.nativeEvent.layout.width)}
        >
          <Animated.View style={[styles.segmentPill, pillStyle]} />
          <TouchableOpacity style={styles.segmentButton} onPress={() => setActiveTab('profile')}>
            <Text
              style={[
                styles.segmentText,
                activeTab === 'profile' ? styles.segmentTextActive : styles.segmentTextInactive,
              ]}
            >
            {t('profile.tabMe')}
          </Text>
        </TouchableOpacity>
          <TouchableOpacity style={styles.segmentButton} onPress={() => setActiveTab('friends')}>
            <Text
              style={[
                styles.segmentText,
                activeTab === 'friends' ? styles.segmentTextActive : styles.segmentTextInactive,
              ]}
            >
            {t('profile.tabFriends')}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentArea}
        >
          {activeTab === 'profile' ? renderProfileContent() : renderFriendsContent()}
        </ScrollView>

        <View style={styles.homeIndicatorArea}>
          <View style={styles.homeIndicator} />
        </View>
            </View>

      {renderWeightModal()}
      
      {/* Уведомление о копировании */}
      {showCopyNotification && (
        <Animated.View
          style={[
            styles.copyNotification,
            {
              opacity: copyNotificationAnim,
              transform: [
                {
                  translateY: copyNotificationAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-50, 0],
                  }),
                },
                {
                  scale: copyNotificationAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.copyNotificationContent, { backgroundColor: notificationColor }]}>
            <Text style={styles.copyNotificationText}>{String(t('profile.copied') || 'Скопировано')}</Text>
          </View>
        </Animated.View>
      )}
      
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
                <Text style={styles.modalTitle}>{t('language.select')}</Text>
                <Text style={styles.modalSubtitleSmall}>{t('profile.languageSubtitle') || 'Выберите комфортный язык интерфейса'}</Text>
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
                  {t('language.russian')}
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
                  {t('language.english')}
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
                  {t('language.kazakh')}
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
    marginHorizontal: 16,
    marginVertical: 16,
    borderRadius: 36,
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
  languageFlag: {
    fontSize: 18,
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    width: '94%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#EEF1F5',
  },
  modalEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 15,
    color: COLORS.textLight,
    marginBottom: 24,
  },
  modalSubtitleSmall: {
    fontSize: 13.5,
    color: COLORS.textLight,
  },
  weightInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  weightInput: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.text,
    minWidth: 100,
    textAlign: 'center',
  },
  weightUnit: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textLight,
    marginLeft: 8,
  },
  weightDiffContainer: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 20,
  },
  weightDiffText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  modalButtonCancel: {
    backgroundColor: '#F5F5F5',
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalButtonSave: {
    overflow: 'hidden',
  },
  modalButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalButtonTextCancel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalButtonTextSave: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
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
    borderRadius: 18,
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


