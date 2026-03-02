import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppSelector } from '@/store/hooks';
import { getThemeColors } from '@/utils/theme';

export default function GoalDetail() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <Text style={[styles.title, { color: colors.text }]}>{t('goals.title')}</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>{t('goals.detail')}</Text>
      <Text style={{ color: colors.text }}>{t('goals.idLabel', { id: id ?? '-' })}</Text>
      <Text style={{ color: colors.muted }}>{t('goals.detailPlaceholder')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
  },
});
