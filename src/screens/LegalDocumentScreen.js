import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';

const LegalDocumentScreen = ({ navigation, route }) => {
  const { t } = useLanguage();
  const type = route?.params?.type || 'privacy'; // 'privacy' | 'terms'

  const { title, rawText } = useMemo(() => {
    if (type === 'terms') {
      return { 
        title: String(t('privacy.termsTitle')), 
        rawText: String(t('privacy.termsText'))
      };
    }
    return { 
      title: String(t('privacy.privacyPolicyTitle')), 
      rawText: String(t('privacy.privacyPolicyText'))
    };
  }, [type, t]);

  const paragraphs = useMemo(() => {
    // У нас текст "псевдо-markdown" — просто красиво разбиваем на абзацы
    return String(rawText)
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(l => l.trimEnd());
  }, [rawText]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>{String(t('privacy.backButton'))}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {paragraphs.map((line, idx) => {
          if (!line) return <View key={`sp-${idx}`} style={styles.spacer} />;
          if (line.startsWith('# ')) {
            return (
              <Text key={`h1-${idx}`} style={styles.h1}>
                {line.replace(/^#\s+/, '')}
              </Text>
            );
          }
          if (/^\d+\./.test(line)) {
            return (
              <Text key={`h2-${idx}`} style={styles.h2}>
                {line}
              </Text>
            );
          }
          if (/^\d+\.\d+/.test(line)) {
            return (
              <Text key={`h3-${idx}`} style={styles.h3}>
                {line}
              </Text>
            );
          }
          if (line.startsWith('- ')) {
            return (
              <Text key={`li-${idx}`} style={styles.li}>
                {'\u2022'} {line.replace(/^-+\s+/, '')}
              </Text>
            );
          }
          return (
            <Text key={`p-${idx}`} style={styles.p}>
              {line}
            </Text>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  backText: { fontSize: 13, fontWeight: '700', color: '#111827' },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.2,
  },
  headerSpacer: { width: 56 }, // чтобы заголовок был по центру
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 24 },
  spacer: { height: 10 },
  h1: { fontSize: 22, fontWeight: '900', color: '#111827', marginTop: 6, marginBottom: 6 },
  h2: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 10, marginBottom: 4 },
  h3: { fontSize: 14, fontWeight: '800', color: '#111827', marginTop: 8, marginBottom: 2 },
  p: { fontSize: 13, lineHeight: 19, color: '#374151' },
  li: { fontSize: 13, lineHeight: 19, color: '#374151', paddingLeft: 6 },
});

export default LegalDocumentScreen;


