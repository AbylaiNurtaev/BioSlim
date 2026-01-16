import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../constants/colors';
import { isVerySmallScreen } from '../utils/responsive';
import { Check, Crown } from 'lucide-react-native';

const SubscriptionScreen = ({ route }) => {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const params = route?.params || {};
  const { onNext } = params;

  const handleSkip = () => {
    if (onNext && typeof onNext === 'function') {
      onNext();
    } else {
      navigation.goBack();
    }
  };

  const handleContinue = () => {
    if (onNext && typeof onNext === 'function') {
      onNext();
    } else {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.secondary]}
        style={styles.gradient}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Заголовок */}
            <View style={styles.header}>
              <Crown size={48} color="#FFD700" style={styles.crownIcon} />
              <Text style={styles.title}>
                {t('subscription.title') || 'Премиум подписка'}
              </Text>
              <Text style={styles.subtitle}>
                {t('subscription.subtitle') ||
                  'Получите доступ ко всем функциям'}
              </Text>
            </View>

            {/* Планы подписки */}
            <View style={styles.plansContainer}>
              {/* Месячная подписка */}
              <TouchableOpacity
                style={styles.planCard}
                activeOpacity={0.8}
              >
                <View style={styles.planHeader}>
                  <Text style={styles.planTitle}>
                    {t('subscription.monthly') || 'Месячная'}
                  </Text>
                </View>
                <Text style={styles.planPrice}>—</Text>
                <Text style={styles.planPeriod}>
                  {t('subscription.perMonth') || 'в месяц'}
                </Text>
              </TouchableOpacity>

              {/* Годовая подписка */}
              <TouchableOpacity
                style={[styles.planCard, styles.recommendedCard]}
                activeOpacity={0.8}
              >
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>
                    {t('subscription.recommended') || 'Рекомендуется'}
                  </Text>
                </View>
                <View style={styles.planHeader}>
                  <Text style={styles.planTitle}>
                    {t('subscription.yearly') || 'Годовая'}
                  </Text>
                </View>
                <Text style={styles.planPrice}>—</Text>
                <Text style={styles.planPeriod}>
                  {t('subscription.perYear') || 'в год'}
                </Text>
                <Text style={styles.planSavings}>
                  {t('subscription.save') || 'Экономия'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Преимущества */}
            <View style={styles.featuresContainer}>
              <Text style={styles.featuresTitle}>
                {t('subscription.features') || 'Что включено:'}
              </Text>
              {[
                t('subscription.feature1') || 'Неограниченный доступ',
                t('subscription.feature2') || 'Все функции',
                t('subscription.feature3') || 'Без рекламы',
              ].map((feature, index) => (
                <View key={index} style={styles.featureItem}>
                  <Check size={20} color={COLORS.primary} />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            {/* Кнопки */}
            <View style={styles.buttonsContainer}>
              <TouchableOpacity
                style={styles.continueButton}
                onPress={handleContinue}
                activeOpacity={0.8}
              >
                <Text style={styles.continueButtonText}>
                  {t('subscription.continue') || 'Продолжить'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.skipButton}
                onPress={handleSkip}
                activeOpacity={0.8}
              >
                <Text style={styles.skipButtonText}>
                  {t('subscription.skip') || 'Пропустить'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: isVerySmallScreen ? 20 : 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  crownIcon: {
    marginBottom: 16,
  },
  title: {
    fontSize: isVerySmallScreen ? 24 : 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: isVerySmallScreen ? 14 : 16,
    color: '#FFFFFF',
    textAlign: 'center',
    opacity: 0.9,
  },
  plansContainer: {
    marginBottom: 32,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  recommendedCard: {
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  recommendedBadge: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    backgroundColor: '#FFD700',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  recommendedText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
  },
  planHeader: {
    alignItems: 'center',
    marginBottom: 12,
  },
  planTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  planPrice: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 4,
  },
  planPeriod: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  planSavings: {
    fontSize: 12,
    color: COLORS.primary,
    textAlign: 'center',
    fontWeight: '600',
  },
  featuresContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#FFFFFF',
    marginLeft: 12,
  },
  buttonsContainer: {
    gap: 12,
  },
  continueButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.8,
  },
});

export default SubscriptionScreen;
