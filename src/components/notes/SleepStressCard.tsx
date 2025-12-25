import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SkeletonLoader } from '../SkeletonLoader';
import { COLORS } from '../../constants/colors';
import { useLanguage } from '../../context/LanguageContext';

interface SleepStressCardProps {
  emoji: string;
  text: string;
  color: string;
  isLoading: boolean;
  onPress: () => void;
  hasData?: boolean; // Флаг, что данные заполнены
}

const SleepStressCard: React.FC<SleepStressCardProps> = ({
  emoji,
  text,
  color,
  isLoading,
  onPress,
  hasData = false,
}) => {
  const { t } = useLanguage();
  // Определяем, показывать ли отметку
  const showCheckmark = hasData && !isLoading && text !== t('notes.sleepStressClickToRate');
  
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
          colors={['rgba(249, 115, 22, 0.08)', 'rgba(249, 115, 22, 0.03)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientOverlay}
        />
      )}
      
      <View style={styles.headerRow}>
        <Text style={styles.trackerCardTitle}>{t('notes.sleepStress')}</Text>
        {showCheckmark && (
          <View style={styles.checkmarkBadge}>
            <Text style={styles.checkmarkIcon}>✓</Text>
          </View>
        )}
      </View>
      
      <View style={styles.sleepStressCardContent}>
        <View style={[styles.emojiContainer, showCheckmark && styles.emojiContainerFilled]}>
          <Text style={styles.sleepStressEmoji}>{emoji}</Text>
        </View>
        <Text style={[styles.sleepStressText, { color }, showCheckmark && styles.sleepStressTextFilled]} numberOfLines={2}>
          {text}
        </Text>
      </View>
      
      {isLoading ? (
        <View style={styles.sleepStressLoading}>
          <SkeletonLoader width={60} height={20} borderRadius={10} />
        </View>
      ) : (
        <View style={styles.sleepStressFooter}>
          <Text style={[styles.sleepStressFooterText, showCheckmark && styles.sleepStressFooterTextFilled]}>
            {showCheckmark ? t('notes.sleepStressMarked') : t('notes.sleepStressClick')}
          </Text>
          <Text style={[styles.chevronSmall, showCheckmark && styles.chevronSmallFilled]}>›</Text>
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
  trackerCardFilled: {
    borderWidth: 2,
    borderColor: '#F97316',
    shadowColor: '#F97316',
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
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkIcon: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  sleepStressCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    paddingVertical: 8,
  },
  emojiContainer: {
    marginBottom: 12,
  },
  emojiContainerFilled: {
    transform: [{ scale: 1.1 }],
  },
  sleepStressEmoji: {
    fontSize: 48,
  },
  sleepStressText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  sleepStressTextFilled: {
    fontWeight: '700',
    fontSize: 15,
  },
  sleepStressLoading: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  sleepStressFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  sleepStressFooterText: {
    fontSize: 12,
    color: COLORS.textLight,
    marginRight: 4,
  },
  sleepStressFooterTextFilled: {
    color: '#F97316',
    fontWeight: '600',
  },
  chevronSmall: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  chevronSmallFilled: {
    color: '#F97316',
  },
});

export default SleepStressCard;

