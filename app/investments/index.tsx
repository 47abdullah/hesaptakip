import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchAssets } from '@/store/slices/assetsSlice';
import { getThemeColors } from '@/utils/theme';

export default function InvestmentsIndex() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const assets = useAppSelector((state) => state.assets.items);
  const loading = useAppSelector((state) => state.assets.loading);

  useEffect(() => {
    dispatch(fetchAssets()).catch(() => undefined);
  }, [dispatch]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>{t('investments.title')}</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>{t('investments.heroSubtitle')}</Text>
        </View>
        <Pressable
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/investments/new')}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addButtonText}>{t('investments.addAction')}</Text>
        </Pressable>
      </View>

      <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.primary }]}>
          <Ionicons name="trending-up-outline" size={20} color="#FFFFFF" />
        </View>
        <View style={styles.heroText}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>{t('investments.heroTitle')}</Text>
          <Text style={[styles.heroSubtitle, { color: colors.muted }]}>{t('investments.heroSubtitle')}</Text>
        </View>
      </View>

      <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.summaryRow}>
          <View>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>{t('investments.summaryTitle')}</Text>
            <Text style={[styles.summarySubtitle, { color: colors.muted }]}>
              {t('investments.summarySubtitle')}
            </Text>
          </View>
          <Ionicons name="analytics-outline" size={22} color={colors.primary} />
        </View>
        <View style={styles.summaryStats}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.muted }]}>{assets.length}</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{t('investments.list')}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.muted }]}>0%</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{t('transactions.thisMonth')}</Text>
          </View>
        </View>
      </View>

      {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}

      {!loading && assets.length === 0 && (
        <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('investments.emptyTitle')}</Text>
          <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{t('investments.emptySubtitle')}</Text>
          <Pressable
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/investments/new')}>
            <Text style={styles.primaryButtonText}>{t('investments.addAction')}</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.list}>
        {assets.map((asset) => (
          <Pressable
            key={asset.id}
            style={[styles.assetCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push(`/investments/${asset.id}`)}>
            <View style={[styles.assetIcon, { backgroundColor: colors.background }]}>
              <Text style={[styles.assetIconText, { color: colors.primary }]}>
                {asset.symbol.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.assetText}>
              <Text style={[styles.assetTitle, { color: colors.text }]}>{asset.name}</Text>
              <Text style={[styles.assetSubtitle, { color: colors.muted }]}>
                {asset.symbol} · {asset.currency}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 18,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  heroSubtitle: {
    fontSize: 12,
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  summarySubtitle: {
    fontSize: 12,
  },
  summaryStats: {
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  statValue: {
    fontSize: 12,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 6,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  muted: {
    fontSize: 13,
  },
  primaryButton: {
    marginTop: 6,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  list: {
    gap: 12,
  },
  assetCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  assetIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assetIconText: {
    fontSize: 16,
    fontWeight: '700',
  },
  assetText: {
    flex: 1,
    gap: 4,
  },
  assetTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  assetSubtitle: {
    fontSize: 12,
  },
});
