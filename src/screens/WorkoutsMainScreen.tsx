import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Alert, TextInput, Share, Linking, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Copy, Share2 } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { COLORS } from '../constants/colors';
import { apiService, FriendData, ReferralLinkResponse } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { useLanguage } from '../context/LanguageContext';

const WorkoutsMainScreen = ({ navigation }: any) => {
  const { t, language } = useLanguage();
  const { authToken } = useOnboarding();
  
  // Конвертация кг в фунты
  const convertKgToLbs = useCallback((kg: number): number => {
    return Math.round(kg / 0.453592);
  }, []);

  // Получение единицы измерения веса
  const getWeightUnit = useCallback((): string => {
    return language === 'en' ? 'lbs' : String(t('profile.weightUnit'));
  }, [language, t]);

  // Форматирование веса с учетом языка
  const formatWeight = useCallback((weightKg: number | string | undefined): string => {
    if (!weightKg) return '—';
    const weight = typeof weightKg === 'string' ? parseFloat(weightKg) : weightKg;
    if (isNaN(weight)) return '—';
    
    if (language === 'en') {
      return `${convertKgToLbs(weight)}`;
    }
    return `${weight}`;
  }, [language, convertKgToLbs]);
  
  // Функция для перевода значений параметров (goal)
  const translateGoal = useCallback((value: string | undefined): string => {
    if (!value) return '—';
    const valueLower = String(value).toLowerCase();
    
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
  }, [language]);
  
  // State для друзей
  const [friends, setFriends] = useState<FriendData[]>([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [friendsLoaded, setFriendsLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // State для реферальной программы
  const [referralInfo, setReferralInfo] = useState<ReferralLinkResponse | null>(null);
  const [isLoadingReferral, setIsLoadingReferral] = useState(false);
  const [referralLoaded, setReferralLoaded] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [isAcceptingInvite, setIsAcceptingInvite] = useState(false);
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);
  const [showCopyNotification, setShowCopyNotification] = useState(false);
  const copyNotificationAnim = useRef(new Animated.Value(0)).current;
  
  // Анимации
  const fadeAnims = useMemo(() => Array.from({ length: 10 }, () => new Animated.Value(0)), []);

  // Референсы для реферальной ссылки
  const referralLink = referralInfo?.link || referralInfo?.url || 'https://bioslim.app';
  // Извлекаем код из ссылки, если он не пришел отдельно
  const referralCode = referralInfo?.code || (referralLink.includes('/invite/') 
    ? referralLink.split('/invite/')[1]?.split('?')[0] || ''
    : '');

  // Анимация для элементов страницы
  useEffect(() => {
    console.log('🎬 Запускаю анимацию элементов страницы');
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
    const anim = fadeAnims[index] || fadeAnims[Math.min(index, fadeAnims.length - 1)];
    if (!anim) {
      console.warn(`⚠️ getAnimatedStyle: нет анимации для индекса ${index}, возвращаю видимый стиль`);
      return { opacity: 1, transform: [{ translateY: 0 }] };
    }
    
    return {
      opacity: anim,
      transform: [
        {
          translateY: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [20, 0],
          }),
        },
      ],
    };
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
        setFriendsLoaded(true);
      } else {
        setFriendsError(response.error || String(t('profile.loadingError')));
      }
    } catch (error: any) {
      setFriendsError(error.message || String(t('profile.loadingError')));
    } finally {
      setIsLoadingFriends(false);
    }
  }, [authToken, friendsLoaded, t]);

  const fetchReferralLink = useCallback(async (force = false) => {
    if (!authToken) return;

    if (referralLoaded && !force) {
      return;
    }

    setIsLoadingReferral(true);

    try {
      const response = await apiService.getFriendsReferralLink(authToken);
      console.log('📱 Referral API response:', response);

      if (response.success && response.data) {
        // Исправляем домен: заменяем calify.app на bioslim.app
        const referralData = { ...response.data };
        if (referralData.link) {
          referralData.link = referralData.link.replace(/calify\.app/g, 'bioslim.app');
        }
        if (referralData.url) {
          referralData.url = referralData.url.replace(/calify\.app/g, 'bioslim.app');
        }
        
        setReferralInfo(referralData);
        setReferralLoaded(true);
        console.log('✅ Referral info loaded:', referralData);
      } else {
        console.error('❌ Failed to load referral link:', response.error);
      }
    } catch (error) {
      console.error('Error loading referral link:', error);
    } finally {
      setIsLoadingReferral(false);
    }
  }, [authToken, referralLoaded]);

  // Функция для обновления списка друзей при pull-to-refresh
  const onRefresh = useCallback(async () => {
    if (!authToken) return;
    
    setRefreshing(true);
    try {
      // Обновляем список друзей и реферальную информацию
      await Promise.all([
        fetchFriends(true),
        fetchReferralLink(true)
      ]);
    } catch (error) {
      console.error('Error refreshing friends:', error);
    } finally {
      setRefreshing(false);
    }
  }, [authToken, fetchFriends, fetchReferralLink]);

  const handleAcceptInvite = async () => {
    if (!inviteCode.trim()) {
      Alert.alert(String(t('profile.enterCode')), String(t('profile.enterCodeText')));
      return;
    }
    if (!authToken) return;

    setIsAcceptingInvite(true);
    setInviteStatus(null);

    try {
      const response = await apiService.acceptFriendInvite(authToken, inviteCode.trim());

      if (response.success) {
        setInviteStatus(String(t('profile.inviteSuccess')));
        setInviteCode('');
        
        setTimeout(() => {
          fetchFriends(true);
        }, 500);
      } else {
        setInviteStatus(response.error || String(t('profile.inviteFailed')));
      }
    } catch (error: any) {
      console.error('Accept invite error:', error);
      setInviteStatus(error.message || String(t('profile.inviteFailed')));
    } finally {
      setIsAcceptingInvite(false);
    }
  };

  const handleCopyReferral = async () => {
    if (!referralCode) return;
    
    try {
      await Clipboard.setStringAsync(referralCode);
      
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
      console.error('Copy error:', error);
      Alert.alert(String(t('profile.copyError')), String(t('profile.copyErrorText')));
    }
  };

  const handleShareLink = async () => {
    if (!referralCode) {
      Alert.alert(String(t('profile.enterCode')), String(t('profile.enterCodeText')));
      return;
    }
    
    try {
      const shareText = `${String(t('profile.shareMessage'))}\n\n${String(t('profile.shareCodeLabel'))}: ${referralCode}`;
      await Share.share({
        message: shareText,
      });
    } catch (error) {
      console.log(error);
    }
  };

  // Функция для извлечения кода из URL
  const extractReferralCodeFromUrl = useCallback((url: string): string | null => {
    if (!url) return null;
    
    try {
      // Обработка различных форматов ссылок:
      // 1. https://bioslim.app/invite/CODE
      // 2. https://bioslim.app/invite/CODE?param=value
      // 3. calify://invite/CODE
      // 4. https://bioslim.app?code=CODE
      // 5. calify://?code=CODE
      
      const urlObj = new URL(url);
      
      // Проверяем query параметр code
      if (urlObj.searchParams.has('code')) {
        return urlObj.searchParams.get('code');
      }
      
      // Проверяем путь /invite/CODE
      const pathMatch = url.match(/\/invite\/([^/?]+)/i);
      if (pathMatch && pathMatch[1]) {
        return pathMatch[1];
      }
      
      // Проверяем путь invite/CODE (без слеша в начале)
      const pathMatch2 = url.match(/invite\/([^/?]+)/i);
      if (pathMatch2 && pathMatch2[1]) {
        return pathMatch2[1];
      }
      
      return null;
    } catch (error) {
      // Если URL невалидный, пробуем простой regex
      const simpleMatch = url.match(/(?:invite\/|code=)([^/?&]+)/i);
      if (simpleMatch && simpleMatch[1]) {
        return simpleMatch[1];
      }
      return null;
    }
  }, []);

  // Обработка входящих ссылок (deep linking)
  const handleIncomingUrl = useCallback(async (url: string) => {
    console.log('🔗 Получена ссылка:', url);
    
    const code = extractReferralCodeFromUrl(url);
    if (code) {
      console.log('✅ Извлечен код из ссылки:', code);
      
      // Если пользователь авторизован, автоматически заполняем поле и принимаем приглашение
      if (authToken) {
        setInviteCode(code);
        setInviteStatus(null);
        
        // Небольшая задержка перед автоматическим принятием, чтобы пользователь видел код
        setTimeout(async () => {
          setIsAcceptingInvite(true);
          
          try {
            const response = await apiService.acceptFriendInvite(authToken, code.trim());
            
            if (response.success) {
              setInviteStatus(String(t('profile.inviteSuccess')));
              setInviteCode('');
              
              setTimeout(() => {
                fetchFriends(true);
              }, 500);
            } else {
              setInviteStatus(response.error || String(t('profile.inviteError')));
            }
          } catch (error: any) {
            console.error('Accept invite error:', error);
            setInviteStatus(error.message || String(t('profile.inviteError')));
          } finally {
            setIsAcceptingInvite(false);
          }
        }, 500);
      } else {
        // Если не авторизован, сохраняем код для использования после авторизации
        setInviteCode(code);
        Alert.alert(
          String(t('profile.enterCode')),
          String(t('profile.enterCodeText')) + '\n\n' + String(t('profile.codeFromLink')) + ': ' + code
        );
      }
    }
  }, [authToken, extractReferralCodeFromUrl, t, fetchFriends]);

  useEffect(() => {
    // Проверяем, если приложение было запущено через ссылку
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleIncomingUrl(url);
      }
    });

    // Подписываемся на входящие ссылки
    const subscription = Linking.addEventListener('url', (event) => {
      handleIncomingUrl(event.url);
    });

    return () => {
      subscription.remove();
    };
  }, [handleIncomingUrl]);

  // Загружаем данные при монтировании
  useEffect(() => {
    if (authToken) {
      if (!friendsLoaded) {
        fetchFriends();
      }
      if (!referralLoaded) {
        fetchReferralLink();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  const renderFriendCard = (friend: FriendData, index: number) => {
    try {
      if (!friend || !friend.name) {
        return null;
      }
      
      const initials = friend.name?.trim()?.charAt(0)?.toUpperCase() || '•';
      
      // Вычисляем прогресс по весу в зависимости от цели
      const calculateWeightProgress = () => {
        const current = parseFloat(String(friend.currentWeight || '0'));
        const target = parseFloat(String(friend.targetWeight || '0'));
        const goal = String(friend.goal || '').toLowerCase();
        
        if (!current || !target || isNaN(current) || isNaN(target)) return null;
        
        const weightUnit = getWeightUnit();
        
        // Для набора массы: показываем сколько осталось набрать (целевой - текущий)
        // Пример: текущий 60кг, целевой 65кг → "+5кг" (осталось набрать 5кг)
        if (goal.includes('gain') || goal.includes('набор') || goal.includes('масс')) {
          const remaining = target - current;
          const displayRemaining = language === 'en' ? convertKgToLbs(Math.abs(remaining)) : Math.abs(remaining).toFixed(1);
          if (remaining > 0) return `+${displayRemaining}${weightUnit}`; // Осталось набрать
          if (remaining < 0) return `-${displayRemaining}${weightUnit}`; // Перебрал (отрицательное)
          return `0${weightUnit}`; // Достиг цели
        }
        
        // Для похудения: показываем сколько осталось сбросить (текущий - целевой)
        // Пример: текущий 80кг, целевой 75кг → "-5кг" (осталось сбросить 5кг)
        if (goal.includes('lose') || goal.includes('похуд') || goal.includes('сниж')) {
          const remaining = current - target;
          const displayRemaining = language === 'en' ? convertKgToLbs(Math.abs(remaining)) : Math.abs(remaining).toFixed(1);
          if (remaining > 0) return `-${displayRemaining}${weightUnit}`; // Осталось сбросить
          if (remaining < 0) return `+${displayRemaining}${weightUnit}`; // Недостает веса
          return `0${weightUnit}`; // Достиг цели
        }
        
        // Для поддержания веса: показываем разницу
        const diff = target - current;
        return diff !== 0 ? `${diff > 0 ? '+' : ''}${diff.toFixed(1)}${weightUnit}` : `0${weightUnit}`;
      };
      
      const weightProgressText = calculateWeightProgress();
      const planProgressText = weightProgressText || '—';
      
      // Прогресс калорий
      const caloriesProgress = friend.caloriesProgress || 0;
      const todayCalories = friend.todayCalories || 0;
      const dailyCalories = friend.caloriesPerDay || 0;
      const caloriesProgressPercent = Math.min(100, Math.max(0, caloriesProgress));

      const friendKey = friend.id || `${friend.name}-${index}`;

      return (
        <View key={friendKey} style={styles.friendCard}>
          <View style={styles.friendHeader}>
            <View style={styles.friendAvatar}>
              <Text style={styles.friendAvatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.friendName}>{friend.name}</Text>
              <Text style={styles.friendGoal}>{String(t('profile.goal'))}: {translateGoal(friend.goal)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.friendTrend}>
                {planProgressText}
              </Text>
            </View>
          </View>

          {/* Прогресс калорий */}
          <View style={styles.friendStatsRow}>
            <Text style={styles.friendStatsText}>
              {todayCalories} / {dailyCalories} {t('profile.caloriesPerDay')}
            </Text>
            <Text style={styles.friendProgressPercent}>
              {Math.round(caloriesProgressPercent)}%
            </Text>
          </View>

          {/* Прогресс бар калорий */}
          <View style={styles.friendProgressTrack}>
            <LinearGradient
              colors={['#EB6C3E', '#FF8C5A', '#EB6C3E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.friendProgressIndicator, 
                { width: `${caloriesProgressPercent}%` }
              ]}
            />
          </View>

          {/* Вес */}
          <View style={styles.friendActivityRow}>
            <View style={styles.friendActivityBubble}>
              <View style={styles.friendActivityDot} />
              <Text style={styles.friendActivityText}>
                {String(t('profile.currentWeightLabel'))}: {friend.currentWeight ? `${formatWeight(friend.currentWeight)} ${getWeightUnit()}` : '—'}
                {friend.targetWeight ? ` → ${formatWeight(friend.targetWeight)} ${getWeightUnit()}` : ''}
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
          placeholder={String(t('profile.friendCode'))}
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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>{t('tabs.friends')}</Text>
        </View>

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

        <View style={styles.bottomSpacer} />
      </ScrollView>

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
                    outputRange: [-20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.copyNotificationText}>{t('profile.copied')}</Text>
        </Animated.View>
      )}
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
    paddingHorizontal: 24,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 16,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
  },
  friendsHeading: {
    marginBottom: 16,
  },
  friendsHeadingTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#414D54',
  },
  friendsHeadingSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: 'rgba(65,77,84,0.65)',
  },
  inviteCard: {
    marginTop: 12,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: 'rgba(249,250,251,0.18)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inviteTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  inviteSubtitle: {
    fontSize: 13,
    color: COLORS.textLight,
    marginTop: 4,
  },
  referralCodeRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  referralCodeBox: {
    flex: 1,
    backgroundColor: 'rgba(65,77,84,0.04)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.25)',
  },
  referralCodeLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  referralCodeValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  referralCodeValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  copyIconButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  shareButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  referralInputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  referralInput: {
    flex: 1,
    backgroundColor: 'rgba(65,77,84,0.04)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.25)',
  },
  primaryButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButton: {
    minWidth: 100,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inviteStatus: {
    fontSize: 13,
    color: COLORS.textLight,
    textAlign: 'center',
    marginTop: -8,
  },
  friendCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(249,250,251,0.18)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  friendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  friendAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  friendName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  friendGoal: {
    fontSize: 13,
    color: COLORS.textLight,
    marginTop: 2,
  },
  friendTrend: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  friendTrendCaption: {
    fontSize: 11,
    color: COLORS.textLight,
    marginTop: 2,
  },
  friendStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  friendStatsText: {
    fontSize: 13,
    color: COLORS.textLight,
    flex: 1,
  },
  friendProgressPercent: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  friendProgressTrack: {
    height: 8,
    backgroundColor: 'rgba(235,108,62,0.15)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  friendProgressIndicator: {
    height: '100%',
    borderRadius: 4,
  },
  friendActivityRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  friendActivityBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(65,77,84,0.04)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  friendActivityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  friendActivityDotDark: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#414D54',
  },
  friendActivityText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  skeletonContainer: {
    gap: 16,
  },
  friendCardSkeleton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(249,250,251,0.18)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  skeletonActivity: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  bottomSpacer: {
    height: 100,
  },
  copyNotification: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  copyNotificationText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default WorkoutsMainScreen;

/* 
 * ============================================
 * ЗАКОММЕНТИРОВАНО: СТАРЫЙ КОД ТРЕНИРОВОК
 * ============================================
 * Раздел тренировок временно закомментирован.
 * Теперь здесь отображается раздел друзей.
 * ============================================
 */
