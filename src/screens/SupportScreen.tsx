import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackScreenProps } from '@react-navigation/stack';
import { COLORS } from '../constants/colors';
import { RootStackParamList } from '../types/navigation';
import { useLanguage } from '../context/LanguageContext';
import { apiService } from '../services/api';
import { validateEmail } from '../utils/security';

type SupportStatus = {
  type: 'success' | 'error';
  message: string;
};

const SupportScreen = ({ navigation }: StackScreenProps<RootStackParamList, 'Support'>) => {
  const { t } = useLanguage();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [status, setStatus] = useState<SupportStatus | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fallback = useMemo(
    () => ({
      title: 'Support',
      subtitle: 'Describe your issue and we will reply as soon as possible.',
      subjectLabel: 'Subject',
      subjectHint: 'What is your request about?',
      messageLabel: 'Message',
      messageHint: 'Provide as many details as you can.',
      emailLabel: 'Contact email (optional)',
      button: 'Send request',
      back: 'Back',
      sending: 'Sending...',
      success: 'Your message has been sent.',
      description: 'We will contact you shortly.',
      error: 'Failed to send. Please try again later.',
      validation: {
        subjectRequired: 'Please enter a subject.',
        subjectTooLong: 'Subject is too long (max 128 chars).',
        messageRequired: 'Please describe your issue.',
        messageTooLong: 'Message exceeds the 3000 character limit.',
        emailInvalid: 'Enter a valid email address.',
      },
    }),
    []
  );

  const tSupport = (key: string, defaultValue?: string) => {
    const translated = t(`support.${key}`);
    if (Array.isArray(translated)) {
      return translated[0] || defaultValue || fallback[key as keyof typeof fallback];
    }
    return translated || defaultValue || fallback[key as keyof typeof fallback];
  };

  const handleSubmit = async () => {
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    const trimmedEmail = contactEmail.trim();

    if (!trimmedSubject) {
      setStatus({ type: 'error', message: tSupport('validation.subjectRequired') });
      return;
    }

    if (trimmedSubject.length > 128) {
      setStatus({ type: 'error', message: tSupport('validation.subjectTooLong') });
      return;
    }

    if (!trimmedMessage) {
      setStatus({ type: 'error', message: tSupport('validation.messageRequired') });
      return;
    }

    if (trimmedMessage.length > 3000) {
      setStatus({ type: 'error', message: tSupport('validation.messageTooLong') });
      return;
    }

    if (trimmedEmail && !validateEmail(trimmedEmail)) {
      setStatus({ type: 'error', message: tSupport('validation.emailInvalid') });
      return;
    }

    setIsSubmitting(true);
    setStatus(null);

    try {
      const response = await apiService.submitSupportRequest({
        subject: trimmedSubject,
        message: trimmedMessage,
        contactEmail: trimmedEmail || undefined,
      });

      if (response.success) {
        setStatus({ type: 'success', message: `${tSupport('success')} ${tSupport('description')}` });
        setSubject('');
        setMessage('');
        setContactEmail('');
      } else {
        setStatus({ type: 'error', message: response.error || tSupport('error') });
      }
    } catch (error) {
      console.error('Support request failed:', error);
      setStatus({ type: 'error', message: tSupport('error') });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonIcon}>‹</Text>
          </TouchableOpacity>
            <View style={styles.headerText}>
              <Text style={styles.title}>{tSupport('title')}</Text>
              <Text style={styles.subtitle}>{tSupport('subtitle')}</Text>
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>{tSupport('subjectLabel')}</Text>
              <Text style={styles.charCounter}>{`${subject.length}/128`}</Text>
            </View>
            <TextInput
              style={styles.input}
              value={subject}
              onChangeText={(value) => {
                setSubject(value);
                if (status) setStatus(null);
              }}
              placeholder={tSupport('subjectHint')}
              placeholderTextColor="rgba(65,77,84,0.35)"
              maxLength={128}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{tSupport('messageLabel')}</Text>
            <TextInput
              style={styles.messageInput}
              value={message}
              onChangeText={(value) => {
                setMessage(value);
                if (status) setStatus(null);
              }}
              placeholder={tSupport('messageHint')}
              placeholderTextColor="rgba(65,77,84,0.35)"
              multiline
              textAlignVertical="top"
              maxLength={3000}
              numberOfLines={6}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{tSupport('emailLabel')}</Text>
            <TextInput
              style={styles.input}
              value={contactEmail}
              onChangeText={(value) => {
                setContactEmail(value);
                if (status) setStatus(null);
              }}
              placeholder="user@example.com"
              placeholderTextColor="rgba(65,77,84,0.35)"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {status && (
            <Text
              style={[
                styles.statusMessage,
                status.type === 'success' ? styles.statusSuccess : styles.statusError,
              ]}
            >
              {status.message}
            </Text>
          )}

          <TouchableOpacity
            style={styles.button}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={isSubmitting}
          >
            <LinearGradient
              colors={isSubmitting ? ['#9CA3AF', '#6B7280'] : ['#F97316', '#EA580C']}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>
                {isSubmitting ? tSupport('sending') : tSupport('button')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default SupportScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 28,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(65,77,84,0.7)',
    lineHeight: 20,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(15,23,42,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonIcon: {
    fontSize: 20,
    color: '#111827',
    fontWeight: '600',
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    color: 'rgba(65,77,84,0.75)',
    fontWeight: '600',
  },
  fieldLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCounter: {
    fontSize: 11,
    color: 'rgba(65,77,84,0.45)',
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.12)',
    backgroundColor: '#FAFAFC',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
  },
  messageInput: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(65,77,84,0.12)',
    backgroundColor: '#FAFAFC',
    minHeight: 140,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
  },
  statusMessage: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 4,
  },
  statusSuccess: {
    color: '#059669',
  },
  statusError: {
    color: '#EF4444',
  },
  button: {
    marginTop: 8,
    borderRadius: 16,
    overflow: 'hidden',
  },
  buttonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 14,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

