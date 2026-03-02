import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { fetchInstallmentPlans } from '@/store/slices/installmentsSlice';
import { Category } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { formatMoney } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function InstallmentsIndex() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const plans = useAppSelector((state) => state.installments.plans);
  const categories = useAppSelector((state) => state.categories.items);
  const loading = useAppSelector((state) => state.installments.loading);

  useEffect(() => {
    dispatch(fetchCategories()).catch(() => undefined);
    dispatch(fetchInstallmentPlans()).catch(() => undefined);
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
        <View>
          <Text style={[styles.title, { color: colors.text }]}>{t('installments.title')}</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>{t('installments.listHint')}</Text>
        </View>
        <Pressable
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/installments/new')}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addButtonText}>{t('installments.addAction')}</Text>
        </Pressable>
      </View>

      <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.primary }]}>
          <Ionicons name="layers-outline" size={20} color="#FFFFFF" />
        </View>
        <View style={styles.heroText}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>{t('installments.listTitle')}</Text>
          <Text style={[styles.heroSubtitle, { color: colors.muted }]}>
            {t('installments.newPlanSubtitle')}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
        {!loading && plans.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('installments.emptyTitle')}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{t('installments.emptySubtitle')}</Text>
            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/installments/new')}>
              <Text style={styles.primaryButtonText}>{t('installments.addAction')}</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.planList}>
          {plans.map((plan) => {
            const category = categoryMap.get(plan.category_id);
            const totalText = formatMoney(plan.total_amount, plan.currency, locale === 'tr' ? 'tr-TR' : 'en-US');
            const monthlyText = formatMoney(plan.monthly_amount, plan.currency, locale === 'tr' ? 'tr-TR' : 'en-US');
            return (
              <Pressable
                key={plan.id}
                style={[styles.planCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => router.push(`/installments/${plan.id}`)}>
                <View style={styles.planHeader}>
                  <View
                    style={[
                      styles.planIcon,
                      { backgroundColor: category?.color ?? colors.primary },
                    ]}>
                    <Ionicons name={resolveIconName(category?.icon)} size={18} color="#FFFFFF" />
                  </View>
                  <View style={styles.planText}>
                    <Text style={[styles.planTitle, { color: colors.text }]}>{plan.title}</Text>
                    <Text style={[styles.planMeta, { color: colors.muted }]}>
                      {translateCategoryName(category?.name ?? '', locale)}
                    </Text>
                  </View>
                  <View style={styles.planAmount}>
                    <Text style={[styles.planAmountValue, { color: colors.text }]}>{totalText}</Text>
                    <Text style={[styles.planAmountLabel, { color: colors.muted }]}>
                      {plan.installment_count} {t('installments.installmentUnit')}
                    </Text>
                  </View>
                </View>

                <View style={styles.planRow}>
                  <View style={styles.planInfo}>
                    <Text style={[styles.planInfoLabel, { color: colors.muted }]}>
                      {t('installments.startDate')}
                    </Text>
                    <Text style={[styles.planInfoValue, { color: colors.text }]}>
                      {new Date(plan.start_date).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')}
                    </Text>
                  </View>
                  <View style={styles.planInfo}>
                    <Text style={[styles.planInfoLabel, { color: colors.muted }]}>
                      {t('installments.monthlyPayment')}
                    </Text>
                    <Text style={[styles.planInfoValue, { color: colors.text }]}>{monthlyText}</Text>
                  </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  section: {
    gap: 12,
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
  planList: {
    gap: 14,
  },
  planCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  planIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planText: {
    flex: 1,
    gap: 4,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  planMeta: {
    fontSize: 12,
  },
  planAmount: {
    alignItems: 'flex-end',
    gap: 4,
  },
  planAmountValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  planAmountLabel: {
    fontSize: 11,
  },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  planInfo: {
    flex: 1,
    gap: 4,
  },
  planInfoLabel: {
    fontSize: 12,
  },
  planInfoValue: {
    fontSize: 14,
    fontWeight: '700',
  },
});
