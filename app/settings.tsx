import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setLocale, setTheme } from '@/store/slices/settingsSlice';
import { getThemeColors } from '@/utils/theme';

export default function Settings() {
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>{t('settings.title')}</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('settings.language')}</Text>
        <View style={[styles.segmented, { backgroundColor: colors.background }]}>
          <Pressable
            style={[
              styles.segmentedItem,
              locale === 'tr' && styles.segmentedItemActive,
              locale === 'tr' && { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => dispatch(setLocale('tr'))}>
            <Text
              style={[
                styles.segmentedText,
                { color: colors.muted },
                locale === 'tr' && styles.segmentedTextActive,
                locale === 'tr' && { color: colors.text },
              ]}>
              {t('settings.turkish')}
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.segmentedItem,
              locale === 'en' && styles.segmentedItemActive,
              locale === 'en' && { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => dispatch(setLocale('en'))}>
            <Text
              style={[
                styles.segmentedText,
                { color: colors.muted },
                locale === 'en' && styles.segmentedTextActive,
                locale === 'en' && { color: colors.text },
              ]}>
              {t('settings.english')}
            </Text>
          </Pressable>
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('settings.theme')}</Text>
        <View style={[styles.segmented, { backgroundColor: colors.background }]}>
          <Pressable
            style={[
              styles.segmentedItem,
              theme === 'light' && styles.segmentedItemActive,
              theme === 'light' && { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => dispatch(setTheme('light'))}>
            <Text
              style={[
                styles.segmentedText,
                { color: colors.muted },
                theme === 'light' && styles.segmentedTextActive,
                theme === 'light' && { color: colors.text },
              ]}>
              {t('settings.light')}
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.segmentedItem,
              theme === 'dark' && styles.segmentedItemActive,
              theme === 'dark' && { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => dispatch(setTheme('dark'))}>
            <Text
              style={[
                styles.segmentedText,
                { color: colors.muted },
                theme === 'dark' && styles.segmentedTextActive,
                theme === 'dark' && { color: colors.text },
              ]}>
              {t('settings.dark')}
            </Text>
          </Pressable>
        </View>
      </View>
      <Text style={[styles.muted, { color: colors.muted }]}>{t('settings.placeholder')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    gap: 12,
    backgroundColor: '#F8FAFC',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#EEF2F7',
    borderRadius: 12,
    padding: 4,
  },
  segmentedItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentedItemActive: {
    backgroundColor: 'transparent',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  segmentedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentedTextActive: {
    color: '#0F172A',
  },
  muted: {
    color: '#94A3B8',
  },
});
