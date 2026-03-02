import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { fetchInstallmentPlans, fetchUpcomingInstallments } from '@/store/slices/installmentsSlice';
import {
  ensureRecurringInstances,
  fetchRecurringRules,
  fetchUpcomingRecurringInstances,
} from '@/store/slices/recurringSlice';
import { fetchMonthlyTotals, fetchTransactionsByMonth } from '@/store/slices/transactionsSlice';
import { Category, InstallmentInstance, InstallmentPlan, RecurringInstance, RecurringRule } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { endOfMonthTs, startOfMonthTs } from '@/utils/dates';
import { formatMoney } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

const DAY_MS = 24 * 60 * 60 * 1000;
const ICON_BG_OPACITY = 0.18;

type CalendarItem = {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'overdue';
  dueDate: number;
  icon?: keyof typeof Ionicons.glyphMap;
  color?: string;
  kind: 'recurring' | 'installment' | 'transaction';
  isIncome?: boolean;
};

function resolveIconName(icon?: string | null): keyof typeof Ionicons.glyphMap {
  if (!icon) {
    return 'pricetag';
  }
  return icon in Ionicons.glyphMap ? (icon as keyof typeof Ionicons.glyphMap) : 'pricetag';
}

function alpha(hexColor: string, opacity: number): string {
  if (!hexColor.startsWith('#') || hexColor.length !== 7) {
    return hexColor;
  }
  const o = Math.max(0, Math.min(1, opacity));
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${o})`;
}

function normalizeDay(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
}

function dayRange(ts: number): { start: number; end: number } {
  const start = normalizeDay(ts);
  return { start, end: start + DAY_MS - 1 };
}

function formatDueLabel(dueDate: number, now: number): string {
  const diff = Math.ceil((dueDate - now) / DAY_MS);
  if (diff < 0) {
    return t('home.overdue');
  }
  if (diff === 0) {
    return t('common.today');
  }
  if (diff === 1) {
    return t('home.tomorrow');
  }
  return t('home.daysLater', { days: diff });
}

export default function Calendar() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [selectedDate, setSelectedDate] = useState(Date.now());

  const categories = useAppSelector((state) => state.categories.items);
  const categoriesLoading = useAppSelector((state) => state.categories.loading);
  const recurringRules = useAppSelector((state) => state.recurring.rules);
  const recurringUpcoming = useAppSelector((state) => state.recurring.upcoming);
  const recurringLoading = useAppSelector((state) => state.recurring.loading);
  const installmentPlans = useAppSelector((state) => state.installments.plans);
  const installmentUpcoming = useAppSelector((state) => state.installments.upcoming);
  const installmentsLoading = useAppSelector((state) => state.installments.loading);
  const transactions = useAppSelector((state) => state.transactions.items);
  const totals = useAppSelector((state) => state.transactions.totals);
  const transactionsLoading = useAppSelector((state) => state.transactions.loading);
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);

  const localeCode = locale === 'tr' ? 'tr-TR' : 'en-US';
  const monthStart = useMemo(() => startOfMonthTs(selectedDate), [selectedDate]);
  const monthEnd = useMemo(() => endOfMonthTs(selectedDate), [selectedDate]);
  const loading = categoriesLoading || recurringLoading || installmentsLoading || transactionsLoading;

  useEffect(() => {
    dispatch(fetchCategories())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('categories.loadFailed')));
    dispatch(fetchRecurringRules())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('home.loadFailed')));
    dispatch(fetchInstallmentPlans())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('transactions.loadFailed')));
    dispatch(fetchTransactionsByMonth({ monthStart, monthEnd }))
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('transactions.loadFailed')));
    dispatch(fetchMonthlyTotals({ monthStart, monthEnd }))
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('transactions.loadFailed')));
  }, [dispatch, monthEnd, monthStart]);

  useEffect(() => {
    if (recurringRules.length === 0) {
      return;
    }
    const tasks = recurringRules.map((rule) =>
      dispatch(ensureRecurringInstances({ ruleId: rule.id, fromDate: monthStart, toDate: monthEnd }))
        .unwrap()
        .catch(() => null)
    );
    Promise.all(tasks).finally(() => {
      dispatch(fetchUpcomingRecurringInstances({ fromDate: monthStart, toDate: monthEnd }))
        .unwrap()
        .catch(() => Alert.alert(t('common.error'), t('home.loadFailed')));
    });
  }, [dispatch, monthEnd, monthStart, recurringRules]);

  useEffect(() => {
    dispatch(fetchUpcomingInstallments({ fromDate: monthStart, toDate: monthEnd }))
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('transactions.loadFailed')));
  }, [dispatch, monthEnd, monthStart]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((item) => map.set(item.id, item));
    return map;
  }, [categories]);

  const ruleMap = useMemo(() => {
    const map = new Map<string, RecurringRule>();
    recurringRules.forEach((item) => map.set(item.id, item));
    return map;
  }, [recurringRules]);

  const planMap = useMemo(() => {
    const map = new Map<string, InstallmentPlan>();
    installmentPlans.forEach((item) => map.set(item.id, item));
    return map;
  }, [installmentPlans]);

  const monthLabel = useMemo(() => {
    const text = new Date(selectedDate).toLocaleDateString(localeCode, {
      month: 'long',
      year: 'numeric',
    });
    return text.toLocaleUpperCase(localeCode);
  }, [localeCode, selectedDate]);

  const weekDates = useMemo(() => {
    const start = normalizeDay(selectedDate) - DAY_MS * 2;
    return Array.from({ length: 5 }, (_, index) => start + index * DAY_MS);
  }, [selectedDate]);

  const recurringItems = useMemo<CalendarItem[]>(() => {
    const now = Date.now();
    return recurringUpcoming.map((item: RecurringInstance) => {
      const rule = ruleMap.get(item.rule_id);
      const category = rule ? categoryMap.get(rule.category_id) : null;
      return {
        id: item.id,
        title: rule?.title ?? t('home.payment'),
        subtitle: formatDueLabel(item.due_date, now),
        amount: rule?.amount ?? 0,
        currency: rule?.currency ?? 'TRY',
        status: item.status,
        dueDate: item.due_date,
        icon: resolveIconName(category?.icon),
        color: category?.color ?? colors.border,
        kind: 'recurring',
      };
    });
  }, [categoryMap, colors.border, localeCode, recurringUpcoming, ruleMap]);

  const installmentItems = useMemo<CalendarItem[]>(() => {
    const now = Date.now();
    return installmentUpcoming.map((item: InstallmentInstance) => {
      const plan = planMap.get(item.plan_id);
      const category = plan ? categoryMap.get(plan.category_id) : null;
      return {
        id: item.id,
        title: plan?.title ?? t('installments.title'),
        subtitle: formatDueLabel(item.due_date, now),
        amount: item.amount,
        currency: plan?.currency ?? 'TRY',
        status: item.status,
        dueDate: item.due_date,
        icon: resolveIconName(category?.icon),
        color: category?.color ?? colors.border,
        kind: 'installment',
      };
    });
  }, [categoryMap, colors.border, installmentUpcoming, localeCode, planMap]);

  const transactionItems = useMemo<CalendarItem[]>(() => {
    return transactions.map((item) => {
      const category = categoryMap.get(item.category_id);
      const isIncome = item.type === 'income';
      return {
        id: item.id,
        title: category ? translateCategoryName(category.name, locale) : t('common.unknown'),
        subtitle: new Date(item.date).toLocaleDateString(localeCode, {
          day: 'numeric',
          month: 'short',
        }),
        amount: item.amount,
        currency: item.currency ?? 'TRY',
        status: 'paid',
        dueDate: item.date,
        icon: resolveIconName(category?.icon),
        color: category?.color ?? colors.border,
        kind: 'transaction',
        isIncome,
      };
    });
  }, [categoryMap, colors.border, locale, localeCode, transactions]);

  const selectedDayRange = useMemo(() => dayRange(selectedDate), [selectedDate]);

  const dailyTransactions = useMemo(() => {
    return transactionItems.filter(
      (item) => item.dueDate >= selectedDayRange.start && item.dueDate <= selectedDayRange.end
    );
  }, [selectedDayRange.end, selectedDayRange.start, transactionItems]);

  const paidItems = useMemo(() => {
    return [...recurringItems, ...installmentItems].filter(
      (item) => item.status === 'paid'
        && item.dueDate >= selectedDayRange.start
        && item.dueDate <= selectedDayRange.end
    );
  }, [installmentItems, recurringItems, selectedDayRange.end, selectedDayRange.start]);

  const pendingItems = useMemo(() => {
    return [...recurringItems, ...installmentItems].filter((item) => item.status !== 'paid');
  }, [installmentItems, recurringItems]);

  const upcomingItems = useMemo(() => {
    const upcomingEnd = selectedDayRange.start + DAY_MS * 2;
    return pendingItems
      .filter((item) => item.dueDate >= selectedDayRange.start && item.dueDate <= upcomingEnd)
      .sort((a, b) => a.dueDate - b.dueDate);
  }, [pendingItems, selectedDayRange.start]);

  const futureItems = useMemo(() => {
    const upcomingEnd = selectedDayRange.start + DAY_MS * 2;
    return pendingItems
      .filter((item) => item.dueDate > upcomingEnd)
      .sort((a, b) => a.dueDate - b.dueDate);
  }, [pendingItems, selectedDayRange.start]);

  const completedItems = useMemo(() => {
    return [...dailyTransactions, ...paidItems].sort((a, b) => b.dueDate - a.dueDate);
  }, [dailyTransactions, paidItems]);

  const dayEvents = useMemo(() => {
    const map = new Map<number, { overdue: boolean; pending: boolean; completed: boolean }>();
    const mark = (date: number, status: 'overdue' | 'pending' | 'completed') => {
      const key = normalizeDay(date);
      const entry = map.get(key) ?? { overdue: false, pending: false, completed: false };
      entry[status] = true;
      map.set(key, entry);
    };
    const now = Date.now();
    recurringItems.forEach((item) => {
      if (item.status === 'paid') {
        mark(item.dueDate, 'completed');
      } else if (item.dueDate < now) {
        mark(item.dueDate, 'overdue');
      } else {
        mark(item.dueDate, 'pending');
      }
    });
    installmentItems.forEach((item) => {
      if (item.status === 'paid') {
        mark(item.dueDate, 'completed');
      } else if (item.dueDate < now) {
        mark(item.dueDate, 'overdue');
      } else {
        mark(item.dueDate, 'pending');
      }
    });
    transactionItems.forEach((item) => {
      mark(item.dueDate, 'completed');
    });
    return map;
  }, [installmentItems, recurringItems, transactionItems]);

  const dailyExpense = useMemo(() => {
    return dailyTransactions.reduce((sum, item) => {
      if (item.isIncome) {
        return sum;
      }
      return sum + item.amount;
    }, 0);
  }, [dailyTransactions]);

  const monthlyExpense = totals.expense ?? 0;
  const progress = monthlyExpense > 0 ? Math.min(100, Math.round((dailyExpense / monthlyExpense) * 100)) : 0;
  const progressWidth = `${progress}%`;
  const summaryAmount = formatMoney(dailyExpense, 'TRY', localeCode);
  const summaryTotal = formatMoney(monthlyExpense, 'TRY', localeCode);
  const summaryDayLabel = new Date(selectedDate).toLocaleDateString(localeCode, {
    day: 'numeric',
    month: 'short',
  });

  const urgentActive = upcomingItems.some((item) => item.dueDate < Date.now());

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.monthLabel, { color: colors.muted }]}>{monthLabel}</Text>
            <Text style={[styles.title, { color: colors.text }]}>{t('calendar.headerTitle')}</Text>
          </View>
          <Pressable style={[styles.iconButton, { backgroundColor: colors.card }]}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {weekDates.map((date) => {
            const isActive = normalizeDay(date) === normalizeDay(selectedDate);
            const label = new Date(date)
              .toLocaleDateString(localeCode, { weekday: 'short' })
              .replace('.', '');
            const dayNumber = new Date(date).getDate();
            const event = dayEvents.get(normalizeDay(date));
            const dotColor = event?.overdue
              ? colors.expense
              : event?.pending
                ? '#5B5CF7'
                : event?.completed
                  ? colors.positive
                  : colors.border;
            return (
              <Pressable
                key={date}
                onPress={() => setSelectedDate(date)}
                style={[
                  styles.dayPill,
                  isActive && styles.dayPillActive,
                  isActive && { backgroundColor: '#5B5CF7' },
                ]}>
                <Text
                  style={[
                    styles.dayLabel,
                    { color: isActive ? '#E0E7FF' : colors.muted },
                  ]}>
                  {label}
                </Text>
                <Text
                  style={[
                    styles.dayNumber,
                    { color: isActive ? '#FFFFFF' : colors.text },
                  ]}>
                  {dayNumber}
                </Text>
                <View style={[styles.dayDot, { backgroundColor: dotColor }]} />
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.summaryCard}>
          <View style={styles.summaryGlow} />
          <Text style={styles.summaryLabel}>
            {t('calendar.summaryTitle', { day: summaryDayLabel })}
          </Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryAmount}>{summaryAmount}</Text>
            <Text style={styles.summaryTotal}>
              {t('calendar.summaryBudget', { amount: summaryTotal })}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
          <Text style={styles.progressLabel}>{t('calendar.progressLabel', { percent: progress })}</Text>
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: colors.expense }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('calendar.upcomingTitle')}
            </Text>
          </View>
          {urgentActive && (
            <View style={styles.urgentPill}>
              <Text style={styles.urgentText}>{t('calendar.urgent')}</Text>
            </View>
          )}
        </View>

        <View style={styles.cardList}>
          {loading && <Text style={[styles.emptyText, { color: colors.muted }]}>{t('common.loading')}</Text>}
          {!loading && upcomingItems.length === 0 && (
            <Text style={[styles.emptyText, { color: colors.muted }]}>{t('calendar.emptyUpcoming')}</Text>
          )}
          {upcomingItems.map((item) => {
            const amountText = formatMoney(item.amount, item.currency, localeCode);
            const iconColor = item.color ?? colors.primary;
            return (
              <Pressable
                key={item.id}
                style={[styles.paymentCard, { backgroundColor: colors.card }]}
                onPress={() => router.push(item.kind === 'installment' ? '/installments' : '/recurring')}>
                <View style={styles.accentStrip} />
                <View style={styles.cardContent}>
                  <View style={styles.cardLeft}>
                    <View style={[styles.cardIcon, { backgroundColor: alpha(iconColor, ICON_BG_OPACITY) }]}>
                      <Ionicons name={item.icon ?? 'card'} size={18} color={iconColor} />
                    </View>
                    <View>
                      <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text style={[styles.cardSubtitle, { color: colors.muted }]}>{item.subtitle}</Text>
                    </View>
                  </View>
                  <View style={styles.cardRight}>
                    <Text style={[styles.cardAmount, { color: colors.text }]}>-{amountText}</Text>
                    <Text style={styles.cardAction}>{t('calendar.payAction')}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: colors.positive }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('calendar.completedTitle')}
            </Text>
          </View>
        </View>

        <View style={styles.cardList}>
          {loading && <Text style={[styles.emptyText, { color: colors.muted }]}>{t('common.loading')}</Text>}
          {!loading && completedItems.length === 0 && (
            <Text style={[styles.emptyText, { color: colors.muted }]}>{t('calendar.emptyCompleted')}</Text>
          )}
          {completedItems.map((item) => {
            const isIncome = item.isIncome;
            const amountText = formatMoney(item.amount, item.currency, localeCode);
            const iconColor = item.color ?? colors.primary;
            return (
              <View key={item.id} style={[styles.simpleCard, { backgroundColor: colors.card }]}>
                <View style={[styles.cardIcon, { backgroundColor: alpha(iconColor, ICON_BG_OPACITY) }]}>
                  <Ionicons name={item.icon ?? 'checkmark'} size={18} color={iconColor} />
                </View>
                <View style={styles.cardMiddle}>
                  <Text style={[styles.cardTitle, styles.completedTitle, { color: colors.text }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: colors.muted }]}>
                    {item.subtitle}
                  </Text>
                </View>
                <Text style={[styles.cardAmount, { color: isIncome ? colors.positive : colors.expense }]}>
                  {isIncome ? '+' : '-'}
                  {amountText}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: colors.muted }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('calendar.futureTitle')}
            </Text>
          </View>
        </View>

        <View style={styles.cardList}>
          {loading && <Text style={[styles.emptyText, { color: colors.muted }]}>{t('common.loading')}</Text>}
          {!loading && futureItems.length === 0 && (
            <Text style={[styles.emptyText, { color: colors.muted }]}>{t('calendar.emptyFuture')}</Text>
          )}
          {futureItems.map((item) => {
            const amountText = formatMoney(item.amount, item.currency, localeCode);
            const iconColor = item.color ?? colors.primary;
            return (
              <View key={item.id} style={[styles.simpleCard, { backgroundColor: colors.card }]}>
                <View style={[styles.cardIcon, { backgroundColor: alpha(iconColor, ICON_BG_OPACITY) }]}>
                  <Ionicons name={item.icon ?? 'calendar'} size={18} color={iconColor} />
                </View>
                <View style={styles.cardMiddle}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.cardSubtitle, { color: colors.muted }]}>{item.subtitle}</Text>
                </View>
                <Text style={[styles.cardAmount, { color: colors.muted }]}>-{amountText}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Pressable
        style={[styles.fab, { backgroundColor: '#5B5CF7' }]}
        onPress={() => router.push('/(tabs)/add')}>
        <Ionicons name="add" size={24} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    padding: 24,
    paddingBottom: 140,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthLabel: {
    fontSize: 12,
    letterSpacing: 2,
    fontWeight: '600',
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayPill: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    paddingVertical: 10,
    borderRadius: 22,
  },
  dayPillActive: {
    shadowColor: '#5B5CF7',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  dayNumber: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  dayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
  divider: {
    height: 1,
  },
  summaryCard: {
    borderRadius: 26,
    padding: 20,
    backgroundColor: '#6D5CFF',
    overflow: 'hidden',
  },
  summaryGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    top: -120,
    right: -40,
  },
  summaryLabel: {
    color: '#E0E7FF',
    fontSize: 14,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    marginTop: 8,
  },
  summaryAmount: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
  },
  summaryTotal: {
    color: '#D6DBFF',
    fontSize: 14,
    fontWeight: '600',
    paddingBottom: 4,
  },
  progressTrack: {
    height: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    marginTop: 14,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
  },
  progressLabel: {
    color: '#E0E7FF',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'right',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  urgentPill: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  urgentText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },
  cardList: {
    gap: 12,
  },
  paymentCard: {
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  accentStrip: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 4,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  cardAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardAction: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#5B5CF7',
  },
  simpleCard: {
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  cardMiddle: {
    flex: 1,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
  },
  emptyText: {
    fontSize: 12,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 32,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5B5CF7',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
