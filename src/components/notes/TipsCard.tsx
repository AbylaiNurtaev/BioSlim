import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/colors';
import { useLanguage } from '../../context/LanguageContext';

interface TipsCardProps {
  tipText: string;
}

const TipsCard: React.FC<TipsCardProps> = ({ tipText }) => {
  const { t } = useLanguage();
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t('notes.tipTitle')}</Text>
      <Text style={styles.tipText}>{tipText}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  tipText: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.text,
  },
});

export default TipsCard;

