import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '../context/LanguageContext';

const PRIVACY_ACCEPT_KEY = 'privacy_policy_accepted_v1';

const PRIMARY = '#F97316';
const PRIMARY_DISABLED = '#FED7AA';

const PrivacyPolicyConsentScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const [isChecked, setIsChecked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleOpenPolicy = () => navigation.navigate('LegalDocument', { type: 'privacy' });
  const handleOpenTerms = () => navigation.navigate('LegalDocument', { type: 'terms' });
  const nextRoute = route?.params?.nextRoute || 'ReturningUser';

  const canContinue = useMemo(() => isChecked && !isSubmitting, [isChecked, isSubmitting]);

  const handleContinue = async () => {
    if (!canContinue) return;
    setIsSubmitting(true);
    try {
      await AsyncStorage.setItem(PRIVACY_ACCEPT_KEY, 'true');
      navigation.replace(nextRoute);
    } catch (e) {
      Alert.alert(String(t('privacy.error')), String(t('privacy.errorMessage')));
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.center}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />

        <Text style={styles.heading}>{String(t('privacy.consentTitle'))}</Text>

        <View style={styles.checkboxList}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.checkboxRow}
            onPress={() => setIsChecked(v => !v)}
          >
            <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
              {isChecked ? <Text style={styles.checkboxMark}>✓</Text> : null}
            </View>
            <Text style={styles.checkboxText}>
              {String(t('privacy.consentText'))}
              <Text style={styles.link} onPress={handleOpenPolicy}>
                {String(t('privacy.privacyPolicy'))}
              </Text>
              <Text style={styles.muted}>{String(t('privacy.and'))}</Text>
              <Text style={styles.link} onPress={handleOpenTerms}>
                {String(t('privacy.termsOfUse'))}
              </Text>
              <Text style={styles.muted}>{String(t('privacy.dot'))}</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.primaryButton, !canContinue && styles.primaryButtonDisabled]}
          onPress={handleContinue}
          disabled={!canContinue}
        >
          <Text style={styles.primaryButtonText}>
            {isSubmitting ? String(t('privacy.saving')) : String(t('privacy.nextButton'))}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    width: 170,
    height: 170,
    marginBottom: 10,
    borderRadius: 12,
  },
  heading: {
    fontSize: 28,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.6,
    marginBottom: 18,
  },
  checkboxList: {
    width: '100%',
    marginBottom: 10,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(17, 24, 39, 0.20)',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  checkboxMark: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 14,
    lineHeight: 16,
  },
  checkboxText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  muted: {
    color: '#6B7280',
  },
  link: {
    color: PRIMARY,
    fontWeight: '800',
  },
  primaryButton: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonDisabled: {
    backgroundColor: PRIMARY_DISABLED,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

export default PrivacyPolicyConsentScreen;


