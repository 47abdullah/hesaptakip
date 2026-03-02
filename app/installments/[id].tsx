import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import {
  fetchInstallmentInstancesByPlan,
  fetchInstallmentPlanById,
  markInstallmentPaid,
} from '@/store/slices/installmentsSlice';
import { Category } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { formatMoney } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function InstallmentDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const plan = useAppSelector((state) => state.installments.currentPlan);
  const instances = useAppSelector((state) => state.installments.planInstances);
  const categories = useAppSelector((state) => state.categories.items);
  const loading = useAppSelector((state) => state.installments.loading);

  useEffect(() => {
    if (typeof id === 'string') {
      dispatch(fetchInstallmentPlanById(id)).catch(() => undefined);
      dispatch(fetchInstallmentInstancesByPlan(id)).catch(() => undefined);
    }
    dispatch(fetchCategories()).catch(() => undefined);
  }, [dispatch, id]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((item) => map.set(item.id, item));
    return map;
  }, [categories]);

  const paidCount = useMemo(
    () => instances.filter((item) => item.status === 'paid').length,
    [instances]
  );
  const remainingBalance = useMemo(() => {
    if (!plan) {
      return 0;
    }
    return Math.max(plan.total_amount - paidCount * plan.monthly_amount, 0);
  }, [plan, paidCount]);

  const planCategory = plan ? categoryMap.get(plan.category_id) : null;
  const totalText = plan
    ? formatMoney(plan.total_amount, plan.currency, locale === 'tr' ? 'tr-TR' : 'en-US')
    : '';
  const monthlyText = plan
    ? formatMoney(plan.monthly_amount, plan.currency, locale === 'tr' ? 'tr-TR' : 'en-US')
    : '';
  const remainingText = plan
    ? formatMoney(remainingBalance, plan.currency, locale === 'tr' ? 'tr-TR' : 'en-US')
    : '';

  const handleMarkPaid = (instanceId: string) => {
    if (!plan) {
      return;
    }
    Alert.alert(t('installments.payAction'), t('installments.payPrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('installments.payAction'),
        onPress: async () => {
          try {
            await dispatch(markInstallmentPaid({ instanceId, planId: plan.id })).unwrap();
            Alert.alert(t('common.save'), t('installments.paySuccess'));
          } catch (error) {
            Alert.alert(t('common.error'), t('installments.payFailed'));
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {plan?.title ?? t('installments.title')}
        </Text>
        <View style={styles.topSpacer} />
      </View>

      {plan && (
        <>
          <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.heroRow}>
              <View
                style={[
                  styles.heroIcon,
                  { backgroundColor: planCategory?.color ?? colors.primary },
                ]}>
                <Ionicons name="layers-outline" size={18} color="#FFFFFF" />
              </View>
              <View style={styles.heroText}>
                <Text style={[styles.heroTitle, { color: colors.text }]}>{plan.title}</Text>
                <Text style={[styles.heroSubtitle, { color: colors.muted }]}>
                  {translateCategoryName(planCategory?.name ?? '', locale)}
                </Text>
              </View>
              <View style={styles.heroMeta}>
                <Text style={[styles.heroAmount, { color: colors.text }]}>{totalText}</Text>
                <Text style={[styles.heroHint, { color: colors.muted }]}>
                  {t('installments.paidSummary', {
                    paid: paidCount,
                    total: plan.installment_count,
                  })}
                </Text>
              </View>
            </View>

            <View style={styles.heroStats}>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.muted }]}>
                  {t('installments.startDate')}
                </Text>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {new Date(plan.start_date).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')}
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.muted }]}>
                  {t('installments.monthlyPayment')}
                </Text>
                <Text style={[styles.statValue, { color: colors.text }]}>{monthlyText}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.muted }]}>
                  {t('installments.remainingBalance')}
                </Text>
                <Text style={[styles.statValue, { color: colors.text }]}>{remainingText}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('installments.paymentsTitle')}
            </Text>
            <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>
              {t('installments.paymentsSubtitle')}
            </Text>
          </View>

          <View style={styles.list}>
            {instances.map((item, index) => {
              const isPaid = item.status === 'paid';
              const amountText = formatMoney(item.amount, plan.currency, locale === 'tr' ? 'tr-TR' : 'en-US');
              return (
                <View
                  key={item.id}
                  style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.listRow}>
                    <View>
                      <Text style={[styles.listTitle, { color: colors.text }]}>
                        {t('installments.installmentUnit')} {index + 1}
                      </Text>
                      <Text style={[styles.listSubtitle, { color: colors.muted }]}>
                        {new Date(item.due_date).toLocaleDateString(
                          locale === 'tr' ? 'tr-TR' : 'en-US'
                        )}
                      </Text>
                    </View>
                    <View style={styles.listMeta}>
                      <Text style={[styles.listAmount, { color: colors.text }]}>{amountText}</Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            borderColor: isPaid ? colors.positive : colors.border,
                            backgroundColor: isPaid ? 'rgba(61, 214, 140, 0.15)' : colors.background,
                          },
                        ]}>
                        <Text style={[styles.statusText, { color: isPaid ? colors.positive : colors.muted }]}>
                          {isPaid ? t('installments.paymentPaid') : t('installments.paymentPending')}
                        </Text>
                      </View>
                    </View>
                  </View>
                  {!isPaid && (
                    <Pressable
                      style={[
                        styles.payButton,
                        { borderColor: colors.border },
                        loading && styles.payButtonDisabled,
                      ]}
                      onPress={() => handleMarkPaid(item.id)}
                      disabled={loading}>
                      <Ionicons name="checkmark-circle-outline" size={18} color={colors.positive} />
                      <Text style={[styles.payButtonText, { color: colors.text }]}>
                        {t('installments.payAction')}
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topSpacer: {
    width: 36,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  heroSubtitle: {
    fontSize: 12,
  },
  heroMeta: {
    alignItems: 'flex-end',
    gap: 4,
  },
  heroAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  heroHint: {
    fontSize: 11,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12,
  },
  list: {
    gap: 12,
  },
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  listSubtitle: {
    fontSize: 12,
  },
  listMeta: {
    alignItems: 'flex-end',
    gap: 6,
  },
  payButton: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  listAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
