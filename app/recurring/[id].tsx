import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { t } from '@/i18n';

export default function RecurringDetail() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('recurring.title')}</Text>
      <Text style={styles.subtitle}>{t('recurring.detail')}</Text>
      <Text>{t('recurring.idLabel', { id: id ?? '-' })}</Text>
      <Text>{t('recurring.detailPlaceholder')}</Text>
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
