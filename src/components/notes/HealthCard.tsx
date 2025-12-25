import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SkeletonLoader } from '../SkeletonLoader';
import { HealthSummary } from '../../services/mobileHealth';
import { COLORS } from '../../constants/colors';
import { useLanguage } from '../../context/LanguageContext';
import { getDeviceHealthApp } from '../../utils/deviceHealth';

interface HealthCardProps {
  healthSummary: HealthSummary | null;
  isLoading: boolean;
  healthError: string | null;
  onRefresh: () => void;
  onConnect: () => void;
}

const HealthCard: React.FC<HealthCardProps> = ({
  healthSummary,
  isLoading,
  healthError,
  onRefresh,
  onConnect,
}) => {
  const { t } = useLanguage();
  const isHealthPlatformSupported = Platform.OS === 'ios' || Platform.OS === 'android';
  
  // Динамически определяем название приложения здоровья
  const healthPlatformName = useMemo(() => {
    if (Platform.OS === 'ios') {
      return t('notes.health.title');
    }
    if (Platform.OS === 'android') {
      const deviceHealthApp = getDeviceHealthApp();
      console.log('🏥 Определено приложение здоровья:', deviceHealthApp.displayName);
      return deviceHealthApp.displayName;
    }
    return 'Health';
  }, [t]);

  const formatNumber = (num: number) => new Intl.NumberFormat('ru-RU').format(num);

  const formatSyncTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return t('notes.health.timeAgo.justNow');
    if (diffMins < 60) return t('notes.health.timeAgo.minutesAgo').replace('{count}', diffMins.toString());
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return t('notes.health.timeAgo.hoursAgo').replace('{count}', diffHours.toString());
    return t('notes.health.timeAgo.longAgo');
  };

  const getHealthSubtitleText = () => {
    if (isLoading) {
      return t('notes.health.sync');
    }

    if (healthSummary) {
      return healthError || t('notes.health.updated').replace('{time}', formatSyncTime(healthSummary.lastSync));
    }

    return healthError || t('notes.health.connect').replace('{platform}', healthPlatformName);
  };

  const stats = healthSummary
    ? [
        { key: 'steps', label: t('notes.health.stats.steps'), value: formatNumber(healthSummary.steps), sub: t('notes.health.units.steps') },
        { key: 'distance', label: t('notes.health.stats.distance'), value: healthSummary.distanceKm.toFixed(1), sub: t('notes.health.units.km') },
        { key: 'energy', label: t('notes.health.stats.energy'), value: formatNumber(healthSummary.activeEnergy), sub: t('notes.health.units.kcal') },
        { key: 'mindful', label: t('notes.health.stats.mindful'), value: formatNumber(healthSummary.mindfulMinutes), sub: t('notes.health.units.min') },
      ]
    : [];

  const heartValue = healthSummary?.heartRate ? `${healthSummary.heartRate} ${t('notes.health.units.bpm')}` : null;

  return (
    <LinearGradient colors={['#0F172A', '#111214']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.healthCard}>
      <View style={styles.healthHeader}>
        <View>
          <Text style={styles.healthTitle}>{healthPlatformName}</Text>
          <Text style={styles.healthSubtitle}>{getHealthSubtitleText()}</Text>
        </View>
        {isHealthPlatformSupported && Platform.OS !== 'android' && (
          <TouchableOpacity
            style={styles.healthRefreshButton}
            onPress={onRefresh}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            <Text style={styles.healthRefreshText}>{isLoading ? '…' : t('notes.health.refresh')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.healthSkeletonRow}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.healthSkeletonItem}>
              <SkeletonLoader width="100%" height={80} borderRadius={12} />
            </View>
          ))}
        </View>
      ) : healthSummary ? (
        <>
          <View style={styles.healthStatsRow}>
            {stats.map((stat) => (
              <View key={stat.key} style={styles.healthStat}>
                <Text style={styles.healthStatLabel}>{stat.label}</Text>
                <Text style={styles.healthStatValue}>{stat.value}</Text>
                <Text style={styles.healthStatSub}>{stat.sub}</Text>
              </View>
            ))}
          </View>
          {heartValue && (
            <View style={styles.healthHeartRow}>
              <Text style={styles.healthHeartLabel}>{t('notes.health.stats.heartRate')}</Text>
              <Text style={styles.healthHeartValue}>{heartValue}</Text>
            </View>
          )}
        </>
      ) : (
        <View style={styles.healthEmptyState}>
          <Text style={styles.healthEmptyText}>
            {healthError || t('notes.health.connectToSee').replace('{platform}', healthPlatformName)}
          </Text>
          {isHealthPlatformSupported && (
            <TouchableOpacity style={styles.healthConnectButton} onPress={onConnect} activeOpacity={0.8}>
              <Text style={styles.healthConnectText}>{t('notes.health.connectButton')}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  healthCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  healthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    ...Platform.select({
      android: {
        paddingRight: 4,
      },
    }),
  },
  healthTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  healthSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  healthRefreshButton: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Platform.OS === 'android' ? 8 : 0,
    flexShrink: 0,
  },
  healthRefreshText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  healthStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  healthStat: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  healthStatLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 4,
  },
  healthStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  healthStatSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  healthHeartRow: {
    marginTop: 18,
    paddingTop: 18,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthHeartLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  healthHeartValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  healthEmptyState: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  healthEmptyText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  healthConnectButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#F97316',
  },
  healthConnectText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  healthSkeletonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  healthSkeletonItem: {
    width: '48%',
    marginBottom: 12,
  },
});

export default HealthCard;

