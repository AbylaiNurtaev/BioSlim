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
  
  // Проверяем, заполнена ли вода полностью
  const isFilled = waterIntake >= waterGoal && waterGoal > 0;
  const showCheckmark = isFilled && !isLoading;

  return (
    <TouchableOpacity 
      style={[
        styles.trackerCard,
        showCheckmark && styles.trackerCardFilled
      ]} 
      onPress={onPress} 
      activeOpacity={0.7}
    >
      {showCheckmark && (
        <LinearGradient
          colors={['rgba(59, 130, 246, 0.08)', 'rgba(59, 130, 246, 0.03)']}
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
        <View style={[styles.iconContainer, showCheckmark && styles.iconContainerFilled]}>
          <Image 
            source={require('../../../assets/icons/coup_of_water.png')} 
            style={styles.waterIcon}
            resizeMode="contain"
          />
        </View>
      </View>
      <View style={styles.waterStats}>
        <Text style={[styles.waterCurrent, showCheckmark && styles.waterCurrentFilled]}>
          {formatWater(waterIntake)} mL
        </Text>
        <Text style={[styles.waterGoal, showCheckmark && styles.waterGoalFilled]}>
          / {formatWater(waterGoal)} mL
        </Text>
      </View>
      {isLoading ? (
        <View style={styles.loading}>
          <SkeletonLoader width={60} height={20} borderRadius={10} />
        </View>
      ) : (
        <View style={styles.footer}>
          <Text style={[styles.footerText, showCheckmark && styles.footerTextFilled]}>
            {showCheckmark ? t('notes.waterMarked') : t('notes.waterClick')}
          </Text>
          <Text style={[styles.chevron, showCheckmark && styles.chevronFilled]}>›</Text>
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
  },
  trackerCardFilled: {
    borderWidth: 2,
    borderColor: '#3B82F6', // Синий цвет для воды
    shadowColor: '#3B82F6',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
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
  },
  iconContainer: {
    marginBottom: 0,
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
  },
  waterCurrent: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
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
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textLight,
    marginRight: 4,
  },
  footerTextFilled: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  chevron: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  chevronFilled: {
    color: '#3B82F6',
  },
});

export default WaterCard;

