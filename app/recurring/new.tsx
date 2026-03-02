import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { fetchRecurringRules } from '@/store/slices/recurringSlice';
import { Category } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { formatMoney } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function RecurringNew() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const rules = useAppSelector((state) => state.recurring.rules);
  const categories = useAppSelector((state) => state.categories.items);
  const loading = useAppSelector((state) => state.recurring.loading);

  useEffect(() => {
    dispatch(fetchCategories()).catch(() => undefined);
    dispatch(fetchRecurringRules()).catch(() => undefined);
  }, [dispatch]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((item) => map.set(item.id, item));
    return map;
  }, [categories]);

  const resolveIconName = (icon?: string | null): keyof typeof Ionicons.glyphMap => {
    if (!icon) {
      return 'pricetag';
    }
    return icon in Ionicons.glyphMap ? (icon as keyof typeof Ionicons.glyphMap) : 'pricetag';
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('recurring.new')}</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>{t('recurring.formSubtitle')}</Text>
      </View>

      <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.infoIcon, { backgroundColor: colors.primary }]}>
          <Ionicons name="repeat-outline" size={20} color="#FFFFFF" />
        </View>
        <View style={styles.infoText}>
          <Text style={[styles.infoTitle, { color: colors.text }]}>{t('recurring.heroTitle')}</Text>
          <Text style={[styles.infoSubtitle, { color: colors.muted }]}>{t('recurring.heroSubtitle')}</Text>
        </View>
        <Pressable
          style={[styles.infoButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/recurring')}>
          <Text style={styles.infoButtonText}>{t('recurring.manageAction')}</Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('recurring.listTitle')}</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>{t('recurring.listHint')}</Text>

        {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
        {!loading && rules.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('recurring.emptyTitle')}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{t('recurring.emptySubtitle')}</Text>
            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/recurring')}>
              <Text style={styles.primaryButtonText}>{t('recurring.manageAction')}</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.ruleList}>
          {rules.map((rule) => {
            const category = categoryMap.get(rule.category_id);
            return (
              <Pressable
                key={rule.id}
                style={[styles.ruleCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => router.push('/recurring')}>
                <View style={styles.ruleHeader}>
                  <View
                    style={[
                      styles.ruleIcon,
                      { backgroundColor: category?.color ?? colors.primary },
                    ]}>
                    <Ionicons name={resolveIconName(category?.icon)} size={18} color="#FFFFFF" />
                  </View>
                  <View style={styles.ruleText}>
                    <Text style={[styles.ruleTitle, { color: colors.text }]}>{rule.title}</Text>
                    <Text style={[styles.ruleMeta, { color: colors.muted }]}>
                      {translateCategoryName(category?.name ?? '', locale)}
                    </Text>
                  </View>
                  <View style={styles.ruleStatus}>
                    <Text style={[styles.ruleAmount, { color: colors.text }]}>
                      {formatMoney(rule.amount, rule.currency)}
                    </Text>
                    <Text style={[styles.ruleStatusText, { color: colors.muted }]}>
                      {rule.is_active === 1 ? t('recurring.active') : t('recurring.paused')}
                    </Text>
                  </View>
                </View>
                <View style={styles.ruleDetailRow}>
                  <Text style={[styles.ruleDetail, { color: colors.muted }]}>
                    {t('recurring.dueDayLabel')}: {rule.due_day}
                  </Text>
                  <Text style={[styles.ruleDetail, { color: colors.muted }]}>
                    {t('recurring.remindLabel')}: {rule.remind_days_before}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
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
    gap: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  infoIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    gap: 6,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  infoSubtitle: {
    fontSize: 12,
  },
  infoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  infoButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12,
  },
  muted: {
    fontSize: 13,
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
  ruleList: {
    gap: 12,
  },
  ruleCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ruleIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleText: {
    flex: 1,
    gap: 4,
  },
  ruleTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  ruleMeta: {
    fontSize: 12,
  },
  ruleStatus: {
    alignItems: 'flex-end',
    gap: 4,
  },
  ruleAmount: {
    fontSize: 13,
    fontWeight: '700',
  },
  ruleStatusText: {
    fontSize: 12,
  },
  ruleDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ruleDetail: {
    fontSize: 12,
  },
});
