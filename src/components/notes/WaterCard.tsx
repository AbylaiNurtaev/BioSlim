import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../../constants/colors';
import { SkeletonLoader } from '../SkeletonLoader';
import { useLanguage } from '../../context/LanguageContext';

interface WaterCardProps {
  waterIntake: number;
  waterGoal: number;
  onPress: () => void;
  isLoading?: boolean;
}

const WaterCard: React.FC<WaterCardProps> = ({ waterIntake, waterGoal, onPress, isLoading = false }) => {
  const { t } = useLanguage();
  const formatWater = (ml: number) => new Intl.NumberFormat('ru-RU').format(ml);
  
  // Проценты наполнения
  const percentage = Math.min(100, Math.max(0, (waterIntake / Math.max(1, waterGoal)) * 100));
  
  // Проверяем, заполнена ли вода полностью
  const isFilled = percentage >= 100;
  const hasIntake = waterIntake > 0;
  const showCheckmark = isFilled && !isLoading;

  // Цвет бордера в зависимости от прогресса (от светло-серого до ярко-синего)
  const borderColor = hasIntake 
    ? `rgba(59, 130, 246, ${0.3 + (percentage / 100) * 0.7})` 
    : '#F0F0F0';

  return (
    <TouchableOpacity 
      style={[
        styles.trackerCard,
        { borderColor },
        hasIntake && styles.trackerCardActive,
        showCheckmark && styles.trackerCardFilled
      ]} 
      onPress={onPress} 
      activeOpacity={0.7}
    >
      {/* Background Fill */}
      {hasIntake && (
        <LinearGradient
          colors={['#E0F2FE', '#BAE6FD']} // sky-100 to sky-200
          style={[
            styles.progressBackground, 
            { height: `${percentage}%` }
          ]}
        />
      )}

      {showCheckmark && (
        <LinearGradient
          colors={['rgba(59, 130, 246, 0.08)', 'rgba(59, 130, 246, 0.02)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientOverlay}
        />
      )}
      
      <View style={styles.headerRow}>
        <Text style={styles.trackerCardTitle}>{t('notes.water')}</Text>
        {showCheckmark && (
          <View style={styles.checkmarkBadge}>
            <Text style={styles.checkmarkIcon}>✓</Text>
          </View>
        )}
      </View>
      
      <View style={styles.waterCardContent}>
        <View style={[styles.iconContainer, hasIntake && styles.iconContainerActive, showCheckmark && styles.iconContainerFilled]}>
          <Image 
            source={require('../../../assets/icons/coup_of_water.png')} 
            style={styles.waterIcon}
            resizeMode="contain"
          />
        </View>
      </View>
      <View style={styles.waterStats}>
        <Text style={[styles.waterCurrent, hasIntake && styles.waterCurrentActive, showCheckmark && styles.waterCurrentFilled]}>
          {formatWater(waterIntake)} mL
        </Text>
        <Text style={[styles.waterGoal, hasIntake && styles.waterGoalActive, showCheckmark && styles.waterGoalFilled]}>
          / {formatWater(waterGoal)} mL
        </Text>
      </View>
      {isLoading ? (
        <View style={styles.loading}>
          <SkeletonLoader width={60} height={20} borderRadius={10} />
        </View>
      ) : (
        <View style={styles.footer}>
          <Text style={[styles.footerText, hasIntake && styles.footerTextActive, showCheckmark && styles.footerTextFilled]}>
            {showCheckmark ? t('notes.waterMarked') : t('notes.waterClick')}
          </Text>
          <Text style={[styles.chevron, hasIntake && styles.chevronActive, showCheckmark && styles.chevronFilled]}>›</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  trackerCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 2,
    borderColor: '#F0F0F0',
  },
  trackerCardActive: {
    borderWidth: 2,
    shadowColor: '#3B82F6',
    shadowOpacity: 0.1,
  },
  trackerCardFilled: {
    borderColor: '#3B82F6', // Синий цвет для воды
    shadowColor: '#3B82F6',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  progressBackground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.8,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    zIndex: 1,
  },
  trackerCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  checkmarkBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3B82F6', // Синий цвет для воды
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkIcon: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  waterCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    height: 80,
    zIndex: 1,
  },
  iconContainer: {
    marginBottom: 0,
  },
  iconContainerActive: {
    transform: [{ scale: 1.05 }],
  },
  iconContainerFilled: {
    transform: [{ scale: 1.1 }],
  },
  waterIcon: {
    width: 60,
    height: 60,
  },
  waterStats: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    zIndex: 1,
  },
  waterCurrent: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  waterCurrentActive: {
    color: '#1D4ED8', // Более темный синий
  },
  waterCurrentFilled: {
    fontWeight: '800',
    fontSize: 19,
  },
  waterGoal: {
    fontSize: 14,
    color: COLORS.textLight,
    marginLeft: 4,
  },
  waterGoalActive: {
    color: '#1E40AF',
    opacity: 0.8,
  },
  waterGoalFilled: {
    color: COLORS.text,
    fontWeight: '600',
  },
  loading: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    marginTop: 16,
    zIndex: 1,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textLight,
    marginRight: 4,
  },
  footerTextActive: {
    color: '#3B82F6',
  },
  footerTextFilled: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  chevron: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  chevronActive: {
    color: '#3B82F6',
  },
  chevronFilled: {
    color: '#3B82F6',
  },
});

export default WaterCard;

