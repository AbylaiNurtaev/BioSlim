import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  RefreshControl,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { COLORS } from '../constants/colors';
import { apiService, LeaderboardEntry, LeaderboardResponse } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';
import { useLanguage } from '../context/LanguageContext';
import { Crown, Flame } from 'lucide-react-native';
import { useHints } from '../hooks/useHints';
import HintOverlay, { HintConfig } from '../components/HintOverlay';

// Оранжевый цвет для выделения
const ORANGE_COLOR = '#EB6C3E';
const ORANGE_LIGHT = '#F97316';

const LeaderboardScreen = () => {
  const { t } = useLanguage();
  const { authToken, userProfile } = useOnboarding();
  
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<LeaderboardResponse['currentUser'] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Refs для подсказок
  const rankRef = React.useRef<View>(null);
  const listRef = React.useRef<View>(null);

  // Хук для управления подсказками
  const {
    hintsEnabled,
    currentHint,
    currentHintIndex,
    totalHints,
    showHint,
    startHints,
    nextHint,
    skipHints,
    closeHint,
    isHintCompleted,
  } = useHints();

  // Определяем цвет в зависимости от пола пользователя
  const userGenderColors = useMemo(() => {
    const gender = userProfile?.gender || 'male';
    const isFemale = gender === 'female' || gender === 'женский' || String(gender).toLowerCase().includes('жен');
    return isFemale 
      ? ['#EC4899', '#DB2777'] as [string, string] // Розовый градиент для женщин
      : ['#F97316', '#EA580C'] as [string, string]; // Оранжевый градиент для мужчин
  }, [userProfile?.gender]);
  
  // Анимации
  const fadeAnims = useMemo(() => Array.from({ length: 20 }, () => new Animated.Value(0)), []);

  // Анимация для элементов страницы
  useEffect(() => {
    fadeAnims.forEach((anim) => anim.setValue(0));
    fadeAnims.forEach((anim, index) => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 450,
        delay: index * 50,
        useNativeDriver: true,
      }).start();
    });
  }, [fadeAnims, leaderboard.length]);

  // Запуск подсказок при первом входе
  useEffect(() => {
    if (!hintsEnabled || !userProfile || showHint || leaderboard.length === 0) {
      return;
    }

    // Небольшая задержка, чтобы элементы успели отрендериться
    const timer = setTimeout(() => {
      const hints: HintConfig[] = [
        {
          id: 'leaderboard_rank',
          targetRef: rankRef,
          title: String(t('hints.leaderboardRank.title')),
          description: String(t('hints.leaderboardRank.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
        },
        {
          id: 'leaderboard_list',
          targetRef: listRef,
          title: String(t('hints.leaderboardList.title')),
          description: String(t('hints.leaderboardList.description')),
          placement: 'bottom' as const,
          offset: { x: 0, y: 10 },
        },
      ].filter((hint) => !isHintCompleted(hint.id));

      if (hints.length > 0) {
        startHints(hints);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [hintsEnabled, userProfile, showHint, leaderboard.length, startHints, isHintCompleted, t]);

  const getAnimatedStyle = (index: number) => {
    const anim = fadeAnims[index] || fadeAnims[Math.min(index, fadeAnims.length - 1)];
    if (!anim) {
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

  const fetchLeaderboard = useCallback(async (force = false) => {
    if (!authToken) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiService.getLeaderboard(authToken);

      if (response.success && response.data) {
        const data = response.data;
        setLeaderboard(data.leaderboard || []);
        setCurrentUser(data.currentUser || null);
      } else {
        setError(response.error || String(t('leaderboard.loadingError')));
      }
    } catch (error: any) {
      setError(error.message || String(t('leaderboard.loadingError')));
    } finally {
      setIsLoading(false);
    }
  }, [authToken, t]);

  const onRefresh = useCallback(async () => {
    if (!authToken) return;
    
    setRefreshing(true);
    try {
      await fetchLeaderboard(true);
    } catch (error) {
      console.error('Error refreshing leaderboard:', error);
    } finally {
      setRefreshing(false);
    }
  }, [authToken, fetchLeaderboard]);

  useEffect(() => {
    if (authToken) {
      fetchLeaderboard();
    }
  }, [authToken, fetchLeaderboard]);

  // Получить топ-3 лидеров
  const topThree = useMemo(() => {
    return leaderboard.filter(entry => entry.rank <= 3).sort((a, b) => a.rank - b.rank);
  }, [leaderboard]);

  // Получить остальных пользователей (начиная с 4-го места)
  const restOfUsers = useMemo(() => {
    return leaderboard.filter(entry => entry.rank > 3).sort((a, b) => a.rank - b.rank);
  }, [leaderboard]);

  // Объединить список остальных пользователей с текущим пользователем, если его нет в списке
  const allUsersList = useMemo(() => {
    if (!currentUser) return restOfUsers;
    
    // Проверяем, есть ли текущий пользователь уже в списке по userId
    const isInList = restOfUsers.some(entry => entry.userId === currentUser.userId);
    if (isInList) return restOfUsers;
    
    // Если текущий пользователь в топ-3, не добавляем его в список
    if (currentUser.rank !== null && currentUser.rank <= 3) return restOfUsers;
    
    // Если текущего пользователя нет в списке, добавляем его
    const combined = [...restOfUsers];
    
    // Определяем rank для отображения
    let displayRank: number;
    if (currentUser.rank === null) {
      // Если rank === null, показываем в конце списка с максимальным rank + 1
      const maxRank = restOfUsers.length > 0 
        ? Math.max(...restOfUsers.map(e => e.rank))
        : 3; // Если список пуст, начинаем с 4
      displayRank = maxRank + 1;
    } else {
      // Используем реальный rank пользователя
      displayRank = currentUser.rank;
    }
    
    combined.push({
      rank: displayRank,
      userId: currentUser.userId,
      name: currentUser.name,
      picture: currentUser.picture,
      streak: currentUser.streak,
    });
    
    // Сортируем по rank, но пользователи с одинаковым rank могут быть в любом порядке
    return combined.sort((a, b) => a.rank - b.rank);
  }, [restOfUsers, currentUser]);

  // Рендер топ-3 лидеров
  const renderTopThree = () => {
    if (topThree.length === 0) return null;

    const first = topThree.find(e => e.rank === 1);
    const second = topThree.find(e => e.rank === 2);
    const third = topThree.find(e => e.rank === 3);

    return (
      <View style={styles.topThreeContainer}>
        {/* 2-е место */}
        {second && (
          <Animated.View style={[styles.topThreeItem, styles.secondPlace, getAnimatedStyle(0)]}>
            <View style={[styles.topThreeAvatarContainer, styles.secondAvatarContainer]}>
              <LinearGradient
                colors={['#E8E8E8', '#C0C0C0', '#A8A8A8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarBorderGradient}
              >
                <Image
                  source={second.picture ? { uri: second.picture } : require('../../assets/icons/user.webp')}
                  style={[styles.topThreeAvatar, styles.secondAvatar]}
                  defaultSource={require('../../assets/icons/user.webp')}
                />
              </LinearGradient>
              <LinearGradient
                colors={['#E8E8E8', '#C0C0C0', '#A8A8A8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.rankBadge}
              >
                <View style={styles.rankBadgeInner}>
                  <Text style={styles.rankBadgeText}>2</Text>
                </View>
              </LinearGradient>
            </View>
            <Text style={styles.topThreeName} numberOfLines={1}>
              {second.name || t('leaderboard.user')}
            </Text>
            <View style={styles.topThreePoints}>
              <Flame size={14} color="#FF6B35" />
              <Text style={styles.topThreePointsText}>{second.streak} {t('leaderboard.days')}</Text>
            </View>
          </Animated.View>
        )}

        {/* 1-е место */}
        {first && (
          <Animated.View style={[styles.topThreeItem, styles.firstPlace, getAnimatedStyle(1)]}>
            <View style={[styles.topThreeAvatarContainer, styles.firstAvatarContainer]}>
              <LinearGradient
                colors={['#FFD700', '#FFA500', '#FF8C00']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarBorderGradient}
              >
                <Image
                  source={first.picture ? { uri: first.picture } : require('../../assets/icons/user.webp')}
                  style={[styles.topThreeAvatar, styles.firstAvatar]}
                  defaultSource={require('../../assets/icons/user.webp')}
                />
              </LinearGradient>
              <View style={styles.crownContainer}>
                <Crown size={24} color="#FFD700" fill="#FFD700" />
              </View>
              <LinearGradient
                colors={['#FFD700', '#FFA500', '#FF8C00', '#FFD700']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.rankBadgeFirst}
              >
                <View style={styles.rankBadgeInnerFirst}>
                  <LottieView
                    source={require('../../assets/Fire animation.json')}
                    autoPlay
                    loop
                    style={styles.fireAnimation}
                  />
                  <Text style={styles.rankBadgeTextFirst}>1</Text>
                </View>
              </LinearGradient>
            </View>
            <Text style={styles.topThreeName} numberOfLines={1}>
              {first.name || t('leaderboard.user')}
            </Text>
            <View style={styles.topThreePoints}>
              <Flame size={14} color="#FF6B35" />
              <Text style={styles.topThreePointsText}>{first.streak} {t('leaderboard.days')}</Text>
            </View>
          </Animated.View>
        )}

        {/* 3-е место */}
        {third && (
          <Animated.View style={[styles.topThreeItem, styles.thirdPlace, getAnimatedStyle(2)]}>
            <View style={[styles.topThreeAvatarContainer, styles.thirdAvatarContainer]}>
              <LinearGradient
                colors={['#CD7F32', '#8B4513', '#A0522D']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarBorderGradient}
              >
                <Image
                  source={third.picture ? { uri: third.picture } : require('../../assets/icons/user.webp')}
                  style={[styles.topThreeAvatar, styles.thirdAvatar]}
                  defaultSource={require('../../assets/icons/user.webp')}
                />
              </LinearGradient>
              <LinearGradient
                colors={['#CD7F32', '#8B4513', '#A0522D', '#CD7F32']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.rankBadge}
              >
                <View style={styles.rankBadgeInner}>
                  <Text style={styles.rankBadgeText}>3</Text>
                </View>
              </LinearGradient>
            </View>
            <Text style={styles.topThreeName} numberOfLines={1}>
              {third.name || t('leaderboard.user')}
            </Text>
            <View style={styles.topThreePoints}>
              <Flame size={14} color="#FF6B35" />
              <Text style={styles.topThreePointsText}>{third.streak} {t('leaderboard.days')}</Text>
            </View>
          </Animated.View>
        )}
      </View>
    );
  };

  // Рендер элемента списка
  const renderListItem = (entry: LeaderboardEntry, index: number) => {
    const isCurrentUser = currentUser?.userId === entry.userId;
    
    const content = (
      <>
        <Text style={[styles.listRank, isCurrentUser && styles.listRankCurrent]}>
          {entry.rank}
        </Text>
        <Image
          source={entry.picture ? { uri: entry.picture } : require('../../assets/icons/user.webp')}
          style={styles.listAvatar}
          defaultSource={require('../../assets/icons/user.webp')}
        />
        <Text style={[styles.listName, isCurrentUser && styles.listNameCurrent]} numberOfLines={1}>
          {isCurrentUser ? t('leaderboard.you') : entry.name || t('leaderboard.user')}
        </Text>
        <Text style={[styles.listPoints, isCurrentUser && styles.listPointsCurrent]}>
          {entry.streak} {t('leaderboard.days')}
        </Text>
      </>
    );
    
    return (
      <Animated.View
        key={entry.userId || `entry-${entry.rank}`}
        style={[
          styles.listItem,
          getAnimatedStyle(index + topThree.length),
        ]}
      >
        {isCurrentUser && (
          <LinearGradient
            colors={userGenderColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.listItemGradient}
          />
        )}
        {content}
      </Animated.View>
    );
  };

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
            tintColor={ORANGE_COLOR}
            colors={[ORANGE_COLOR]}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>{t('leaderboard.title')}</Text>
        </View>

        {isLoading && leaderboard.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={ORANGE_COLOR} />
            <Text style={styles.loadingText}>{t('leaderboard.loading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => fetchLeaderboard(true)}
            >
              <Text style={styles.retryButtonText}>{t('leaderboard.retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : leaderboard.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{t('leaderboard.empty')}</Text>
            <Text style={styles.emptySubtitle}>{t('leaderboard.emptySubtitle')}</Text>
          </View>
        ) : (
          <>
            <View ref={rankRef}>
              {renderTopThree()}
            </View>
            
            {allUsersList.length > 0 && (
              <View ref={listRef} style={styles.listContainer}>
                {allUsersList.map((entry, index) => renderListItem(entry, index))}
              </View>
            )}
          </>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Подсказки */}
      <HintOverlay
        visible={showHint}
        hint={currentHint}
        onClose={closeHint}
        onNext={nextHint}
        onSkip={skipHints}
        totalHints={totalHints}
        currentHintIndex={currentHintIndex}
      />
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
  },
  header: {
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 24,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    color: COLORS.textLight,
  },
  errorContainer: {
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 15,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: ORANGE_COLOR,
  },
  retryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyState: {
    paddingVertical: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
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
  // Топ-3 стили
  topThreeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 8,
  },
  topThreeItem: {
    alignItems: 'center',
    flex: 1,
  },
  secondPlace: {
    marginTop: 30,
  },
  firstPlace: {
    // Центральный элемент без отступа
  },
  thirdPlace: {
    marginTop: 30,
  },
  topThreeAvatarContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  firstAvatarContainer: {
    // Крупный аватар для 1-го места
  },
  secondAvatarContainer: {
    // Меньший аватар для 2-го места
  },
  thirdAvatarContainer: {
    // Меньший аватар для 3-го места
  },
  avatarBorderGradient: {
    borderRadius: 1000,
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topThreeAvatar: {
    borderRadius: 1000,
    borderWidth: 0,
    overflow: 'hidden',
  },
  firstAvatar: {
    width: 92,
    height: 92,
  },
  secondAvatar: {
    width: 72,
    height: 72,
  },
  thirdAvatar: {
    width: 72,
    height: 72,
  },
  crownContainer: {
    position: 'absolute',
    top: -12,
    left: '50%',
    marginLeft: -12,
    zIndex: 1,
  },
  rankBadge: {
    position: 'absolute',
    bottom: -8,
    left: '50%',
    marginLeft: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  rankBadgeFirst: {
    position: 'absolute',
    bottom: -10,
    left: '50%',
    marginLeft: -24,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  rankBadgeInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeInnerFirst: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  fireAnimation: {
    width: 44,
    height: 44,
    position: 'absolute',
  },
  rankBadgeText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  rankBadgeTextFirst: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
    zIndex: 1,
  },
  topThreeName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
    textAlign: 'center',
    maxWidth: 100,
  },
  topThreePoints: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  topThreePointsText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  // Список стили
  listContainer: {
    backgroundColor: '#F5F5F5',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 4,
    backgroundColor: '#E8E8E8',
    borderRadius: 12,
    gap: 12,
    overflow: 'hidden',
  },
  listItemGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 12,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  listRank: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    width: 30,
  },
  listRankCurrent: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  listName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  listNameCurrent: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listPoints: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  listPointsCurrent: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 100,
  },
});

export default LeaderboardScreen;
