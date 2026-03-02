import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { adjustGoalAmount, fetchActiveGoals } from '@/store/slices/goalsSlice';
import {
  ensureRecurringInstances,
  fetchRecurringRules,
  fetchUpcomingRecurringInstances,
} from '@/store/slices/recurringSlice';
import { fetchMonthlyTotals, fetchTransactionsByMonth } from '@/store/slices/transactionsSlice';
import { Category, Goal, RecurringRule } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { endOfMonthTs, startOfMonthTs } from '@/utils/dates';
import { formatMoney, parseMoneyInput } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

type CategoryTotal = {
  categoryId: string;
  category: Category | null;
  amount: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const ICON_BG_OPACITY = 0.16;
const LOGO_SOURCE = require('../../assets/logo/Proder_MobilLOGO_proder.jpg');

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

function formatGoalTargetDate(targetDate: number | null, localeCode: string): string {
  if (!targetDate) {
    return t('goals.targetDateEmpty');
  }
  const month = new Date(targetDate).toLocaleDateString(localeCode, { month: 'long' });
  const normalized = month.charAt(0).toUpperCase() + month.slice(1);
  if (localeCode.startsWith('tr')) {
    return `${normalized}'a kadar`;
  }
  return `Until ${normalized}`;
}

function getGoalTargetLabel(localeCode: string): string {
  return localeCode.startsWith('tr') ? 'Hedef:' : 'Target:';
}

export default function HomeScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const categories = useAppSelector((state) => state.categories.items);
  const categoriesLoading = useAppSelector((state) => state.categories.loading);
  const recurringRules = useAppSelector((state) => state.recurring.rules);
  const upcoming = useAppSelector((state) => state.recurring.upcoming);
  const recurringLoading = useAppSelector((state) => state.recurring.loading);
  const totals = useAppSelector((state) => state.transactions.totals);
  const transactionsLoading = useAppSelector((state) => state.transactions.loading);
  const transactions = useAppSelector((state) => state.transactions.items);
  const goals = useAppSelector((state) => state.goals.items);
  const goalsLoading = useAppSelector((state) => state.goals.loading);
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();
  const [showInsights, setShowInsights] = useState(false);
  const [showAdjust, setShowAdjust] = useState(false);
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null);
  const [adjustText, setAdjustText] = useState('');
  const [adjustValue, setAdjustValue] = useState(0);

  const loading = categoriesLoading
    || transactionsLoading
    || goalsLoading
    || recurringLoading;
  const localeCode = locale === 'tr' ? 'tr-TR' : 'en-US';
  const now = Date.now();
  const today = new Date(now);
  const dayIndex = today.getDate();

  useEffect(() => {
    const now = Date.now();
    const monthStart = startOfMonthTs(now);
    const monthEnd = endOfMonthTs(now);

    dispatch(fetchCategories())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('categories.loadFailed')));
    dispatch(fetchMonthlyTotals({ monthStart, monthEnd }))
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('transactions.loadFailed')));
    dispatch(fetchTransactionsByMonth({ monthStart, monthEnd }))
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('transactions.loadFailed')));
    dispatch(fetchActiveGoals())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('goals.loadFailed')));
    dispatch(fetchRecurringRules())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('home.loadFailed')));
  }, [dispatch]);

  useEffect(() => {
    if (recurringRules.length === 0) {
      return;
    }
    const now = Date.now();
    const rangeEnd = now + 30 * DAY_MS;
    const tasks = recurringRules.map((rule) =>
      dispatch(ensureRecurringInstances({ ruleId: rule.id, fromDate: now, toDate: rangeEnd }))
        .unwrap()
        .catch(() => null)
    );

    Promise.all(tasks).finally(() => {
      dispatch(fetchUpcomingRecurringInstances({ fromDate: now, toDate: rangeEnd }))
        .unwrap()
        .catch(() => Alert.alert(t('common.error'), t('home.loadFailed')));
    });
  }, [dispatch, recurringRules]);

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

  const incomeTotal = totals.income ?? 0;
  const expenseTotal = totals.expense ?? 0;
  const remaining = incomeTotal - expenseTotal;
  const netPositive = remaining >= 0;
  const savingsRate = incomeTotal > 0 ? Math.round((remaining / incomeTotal) * 100) : 0;
  const dailyAverage = dayIndex > 0 ? expenseTotal / dayIndex : 0;

  const incomeBreakdown = useMemo<CategoryTotal[]>(() => {
    const map = new Map<string, number>();
    transactions
      .filter((item) => item.type === 'income')
      .forEach((item) => {
        map.set(item.category_id, (map.get(item.category_id) ?? 0) + item.amount);
      });
    return [...map.entries()]
      .map(([categoryId, amount]) => ({
        categoryId,
        category: categoryMap.get(categoryId) ?? null,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 2);
  }, [categoryMap, transactions]);

  const expenseBreakdown = useMemo<CategoryTotal[]>(() => {
    const map = new Map<string, number>();
    transactions
      .filter((item) => item.type === 'expense')
      .forEach((item) => {
        map.set(item.category_id, (map.get(item.category_id) ?? 0) + item.amount);
      });
    return [...map.entries()]
      .map(([categoryId, amount]) => ({
        categoryId,
        category: categoryMap.get(categoryId) ?? null,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);
  }, [categoryMap, transactions]);

  const activeGoals = useMemo(() => {
    return goals.filter((goal) => goal.status === 'active');
  }, [goals]);
  const latestGoal = useMemo(() => {
    return [...activeGoals].sort((a, b) => b.created_at - a.created_at)[0] ?? null;
  }, [activeGoals]);

  const goalCategoryPool = useMemo(
    () => categories.filter((item) => item.kind !== 'system'),
    [categories]
  );

  const normalizeText = (value: string) => value.trim().toLocaleLowerCase(localeCode);


  const upcomingPreview = useMemo(() => {
    return [...upcoming]
      .sort((a, b) => a.due_date - b.due_date)
      .slice(0, 3);
  }, [upcoming]);

  const topExpense = expenseBreakdown[0] ?? null;
  const topExpenseName = topExpense?.category
    ? translateCategoryName(topExpense.category.name, locale)
    : t('home.insightTopCategoryEmpty');
  const formattedTotal = formatMoney(remaining, 'TRY', localeCode);
  const decimalSeparator = localeCode.startsWith('tr') ? ',' : '.';
  const [totalMain, totalDecimal = '00'] = formattedTotal.split(decimalSeparator);
  const goalTemplates = useMemo(
    () => [
      { label: t('goals.suggestionCar'), icon: 'car-sport-outline' as const },
      { label: t('goals.suggestionHome'), icon: 'home-outline' as const },
      { label: t('goals.suggestionVacation'), icon: 'airplane-outline' as const },
      { label: t('goals.suggestionEducation'), icon: 'school-outline' as const },
      { label: t('goals.suggestionWedding'), icon: 'heart-outline' as const },
      { label: t('goals.suggestionHealth'), icon: 'medkit-outline' as const },
      { label: t('goals.suggestionEmergency'), icon: 'alert-circle-outline' as const },
      { label: t('goals.suggestionElectronics'), icon: 'laptop-outline' as const },
      { label: t('goals.suggestionBaby'), icon: 'happy-outline' as const },
      { label: t('goals.suggestionBusiness'), icon: 'briefcase-outline' as const },
      { label: t('goals.suggestionTravel'), icon: 'compass-outline' as const },
      { label: t('goals.suggestionRenovation'), icon: 'hammer-outline' as const },
      { label: t('goals.suggestionInvestment'), icon: 'trending-up-outline' as const },
      { label: t('goals.suggestionGift'), icon: 'gift-outline' as const },
      { label: t('goals.suggestionHobby'), icon: 'color-palette-outline' as const },
    ],
    [locale]
  );

  const goalCardPalette = [
    { background: '#DAF3E6', accent: '#0FBC85', chip: '#C4F1DE', muted: '#4B7F6B' },
    { background: '#F6E6F3', accent: '#8B5CF6', chip: '#EFE3F6', muted: '#8B5A7A' },
    { background: '#E8F2FF', accent: '#3B82F6', chip: '#DDEBFF', muted: '#5B7DB0' },
    { background: '#FFE9D6', accent: '#F97316', chip: '#FFE0C4', muted: '#A36E3F' },
    { background: '#FDE2E2', accent: '#EF4444', chip: '#FCD6D6', muted: '#A65E5E' },
  ];
  const heroSurface = isDark ? '#0B1F1B' : '#12352E';
  const heroTitleColor = isDark ? '#9EC5B8' : '#B9DCD2';
  const heroAmountColor = isDark ? '#E6FFF6' : '#F4FFFB';
  const heroDecimalColor = isDark ? '#7BAA9E' : '#7BAA9E';
  const heroMetaColor = isDark ? '#8FB6AB' : '#A6C9BF';
  const heroPillBg = isDark ? '#52D6AE' : '#67E8C6';
  const heroPillText = '#0F5132';
  const heroIconBg = isDark ? '#15362F' : '#19473D';
  const heroEyeBg = isDark ? '#12362F' : '#1A4A3F';
  const incomeSurface = isDark ? '#0F1A17' : '#F7FFFB';
  const incomeMuted = isDark ? '#A3B8B1' : '#6B7280';
  const incomeAccent = isDark ? '#6EE7B7' : '#16A34A';
  const incomeIconBg = isDark ? '#17362E' : '#E0F7EC';
  const incomeBadgeBg = isDark ? '#16362E' : '#E6FBEF';
  const incomeBarBg = isDark ? '#1B3B33' : '#DFF7EA';
  const expenseSurface = isDark ? '#121A1D' : '#FFFFFF';
  const expenseMuted = isDark ? '#A0B4BE' : '#6B7280';
  const expenseSubMuted = isDark ? '#7E96A1' : '#9CA3AF';
  const expenseIconBg = isDark ? '#2B1D12' : '#FFF3E8';
  const expenseIconColor = isDark ? '#F59E0B' : '#F97316';
  const latestGoalSurface = isDark ? '#0F3D34' : '#3EE6B0';
  const latestGoalText = isDark ? '#E8FFF7' : '#0F5132';
  const latestGoalTrack = isDark ? 'rgba(15, 81, 50, 0.35)' : 'rgba(15, 81, 50, 0.25)';
  const latestGoalAccent = isDark ? '#7CF4C4' : '#0F5132';

  const resetAdjust = () => {
    setShowAdjust(false);
    setActiveGoal(null);
    setAdjustText('');
    setAdjustValue(0);
  };

  const openQuickAdd = (goal: Goal) => {
    setActiveGoal(goal);
    setAdjustText('');
    setAdjustValue(0);
    setShowAdjust(true);
  };

  const handleAdjustChange = (text: string) => {
    setAdjustText(text);
    setAdjustValue(parseMoneyInput(text));
  };

  const submitAdjust = async () => {
    if (!activeGoal) {
      return;
    }
    if (adjustValue <= 0) {
      Alert.alert(t('common.error'), t('goals.targetRequired'));
      return;
    }

    try {
      await dispatch(adjustGoalAmount({ id: activeGoal.id, delta: adjustValue })).unwrap();
      resetAdjust();
      Alert.alert(t('common.save'), t('goals.updated'));
    } catch (error) {
      Alert.alert(t('common.error'), t('goals.updateFailed'));
    }
  };

  const formattedAdjust = useMemo(
    () => formatMoney(adjustValue || 0, activeGoal?.currency ?? 'TRY', localeCode),
    [adjustValue, activeGoal?.currency, localeCode]
  );

  return (
    <>
      <ScrollView
        stickyHeaderIndices={[0]}
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}>
      <View
        style={[
          styles.stickyHeader,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
            borderBottomWidth: 1,
            paddingTop: insets.top + 10,
          },
        ]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLogoWrap}>
            <Image source={LOGO_SOURCE} style={styles.headerLogo} resizeMode="contain" />
          </View>
          <Pressable style={[styles.iconButton, { backgroundColor: colors.card }]}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.content}>
        <View style={[styles.heroCard, { backgroundColor: heroSurface }]}>
          <View style={styles.heroHeader}>
            <View style={styles.heroTitleRow}>
              <View style={[styles.heroIcon, { backgroundColor: heroIconBg }]}>
                <Ionicons name="wallet-outline" size={16} color="#47E3B7" />
              </View>
              <Text style={[styles.heroTitle, { color: heroTitleColor }]}>Toplam Varlık</Text>
            </View>
            <Pressable style={[styles.heroEye, { backgroundColor: heroEyeBg }]}>
              <Ionicons name="eye-outline" size={16} color="#E5F6F1" />
            </Pressable>
          </View>
          <View style={styles.heroAmountRow}>
            <Text style={[styles.heroAmountMain, { color: heroAmountColor }]}>{totalMain}</Text>
            <Text style={[styles.heroAmountDecimal, { color: heroDecimalColor }]}>
              {decimalSeparator}{totalDecimal}
            </Text>
          </View>
          <View style={styles.heroMetaRow}>
            <View style={[styles.heroMetaPill, { backgroundColor: heroPillBg }]}>
              <Ionicons
                name={netPositive ? 'trending-up-outline' : 'trending-down-outline'}
                size={12}
                color={heroPillText}
              />
              <Text style={[styles.heroMetaPillText, { color: heroPillText }]}>
                %{Math.abs(savingsRate)}
              </Text>
            </View>
            <Text style={[styles.heroMetaText, { color: heroMetaColor }]}>
              Geçen aya göre {netPositive ? '+' : '-'}{formatMoney(Math.abs(remaining), 'TRY', localeCode)}
            </Text>
          </View>
        </View>

        <View style={styles.incomeExpenseRow}>
          <View style={[styles.incomeCardWrap, { backgroundColor: incomeSurface }]}>
            <View style={styles.incomeHeader}>
              <View style={[styles.incomeIconCircle, { backgroundColor: incomeIconBg }]}>
                <Ionicons name="arrow-down-outline" size={16} color={incomeAccent} />
              </View>
              <Pressable style={styles.incomeMenu}>
                <Ionicons name="ellipsis-horizontal" size={14} color="#9CA3AF" />
              </Pressable>
            </View>
            <Text style={[styles.incomeLabel, { color: incomeMuted }]}>Aylık Gelir</Text>
            <Text style={[styles.incomeValue, { color: colors.text }]}>
              {formatMoney(incomeTotal, 'TRY', localeCode)}
            </Text>
            <View style={[styles.incomeBadge, { backgroundColor: incomeBadgeBg }]}>
              <Text style={[styles.incomeBadgeText, { color: incomeAccent }]}>
                +%{Math.abs(savingsRate)} Hedef üstü
              </Text>
            </View>
            <View style={styles.incomeBars}>
              <View style={[styles.incomeBar, { backgroundColor: incomeBarBg }]} />
              <View style={[styles.incomeBar, styles.incomeBarTall, { backgroundColor: incomeBarBg }]} />
              <View style={[styles.incomeBar, styles.incomeBarMid, { backgroundColor: incomeBarBg }]} />
              <View style={[styles.incomeBar, styles.incomeBarTallest, { backgroundColor: incomeBarBg }]} />
            </View>
          </View>
          <View style={styles.expenseColumn}>
            <View style={[styles.expenseCardWrap, { backgroundColor: expenseSurface }]}>
              <View style={styles.expenseHeader}>
                <Text style={[styles.expenseTitle, { color: expenseMuted }]}>Giderler</Text>
                <View style={[styles.expenseIconCircle, { backgroundColor: expenseIconBg }]}>
                  <Ionicons name="arrow-up-outline" size={16} color={expenseIconColor} />
                </View>
              </View>
              <Text style={[styles.expenseValue, { color: colors.text }]}>
                {formatMoney(expenseTotal, 'TRY', localeCode)}
              </Text>
              <Text style={[styles.expenseSub, { color: expenseSubMuted }]}>
                Limit: {formatMoney(incomeTotal, 'TRY', localeCode)}
              </Text>
            </View>
            {latestGoal && (() => {
              const progress = latestGoal.target_amount > 0
                ? Math.min(100, Math.round((latestGoal.current_amount / latestGoal.target_amount) * 100))
                : 0;
              return (
              <View style={[styles.latestGoalCard, { backgroundColor: latestGoalSurface }]}>
                <View style={styles.latestGoalHeader}>
                  <Text style={[styles.latestGoalLabel, { color: latestGoalText }]}>HEDEF</Text>
                  <View style={styles.latestGoalPill}>
                    <Text style={[styles.latestGoalPillText, { color: latestGoalText }]}>
                      {progress}%
                    </Text>
                  </View>
                </View>
                <Text style={[styles.latestGoalTitle, { color: latestGoalText }]} numberOfLines={1}>
                  {latestGoal.title}
                </Text>
                <View style={[styles.latestGoalTrack, { backgroundColor: latestGoalTrack }]}>
                  <View
                    style={[
                      styles.latestGoalFill,
                      {
                        width: `${progress}%`,
                        backgroundColor: latestGoalAccent,
                      },
                    ]}
                  />
                </View>
              </View>
              );
            })()}
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('home.upcomingPayments')}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/recurring')}>
            <Text style={[styles.sectionLink, { color: colors.primary }]}>{t('home.viewAll')}</Text>
          </Pressable>
        </View>

        <View style={styles.expenseList}>
          {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
          {!loading && upcomingPreview.length === 0 && (
            <Text style={[styles.muted, { color: colors.muted }]}>{t('home.upcomingHint')}</Text>
          )}
          {upcomingPreview.map((item) => {
            const rule = ruleMap.get(item.rule_id);
            const category = rule ? categoryMap.get(rule.category_id) : null;
            const iconColor = category?.color ?? colors.primary;
            const title = rule?.title ?? t('home.payment');
            const amountText = rule
              ? formatMoney(rule.amount, rule.currency, localeCode)
              : formatMoney(0, 'TRY', localeCode);
            const dueText = formatDueLabel(item.due_date, Date.now());
            return (
              <Pressable
                key={item.id}
                style={[styles.expenseRow, { backgroundColor: colors.card }]}
                onPress={() => router.push('/recurring')}>
                <View style={[styles.expenseIcon, { backgroundColor: alpha(iconColor, ICON_BG_OPACITY) }]}>
                  <Ionicons name={resolveIconName(category?.icon)} size={16} color={iconColor} />
                </View>
                <View style={styles.expenseInfo}>
                  <Text style={[styles.expenseTitle, { color: colors.text }]}>{title}</Text>
                  <Text style={[styles.expenseSubtitle, { color: colors.muted }]}>{dueText}</Text>
                </View>
                <View style={styles.expenseAmountBlock}>
                  <Text style={[styles.expenseAmount, { color: colors.text }]}>-{amountText}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: '#3B82F6' }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('home.incomeTitle')}</Text>
          </View>
          <View style={styles.amountPill}>
            <Text style={styles.amountPillText}>
              +{formatMoney(incomeTotal, 'TRY', localeCode)}
            </Text>
          </View>
        </View>

        <View style={styles.incomeGrid}>
          {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
          {!loading && incomeBreakdown.length === 0 && (
            <Text style={[styles.muted, { color: colors.muted }]}>{t('home.noIncomeHint')}</Text>
          )}
          {incomeBreakdown.map((item) => {
            const name = item.category
              ? translateCategoryName(item.category.name, locale)
              : t('common.unknown');
            const iconColor = item.category?.color ?? colors.primary;
            return (
              <View key={item.categoryId} style={[styles.incomeCard, { backgroundColor: colors.card }]}>
                <View style={[styles.incomeIcon, { backgroundColor: alpha(iconColor, ICON_BG_OPACITY) }]}>
                  <Ionicons
                    name={resolveIconName(item.category?.icon)}
                    size={18}
                    color={iconColor}
                  />
                </View>
                <Text style={[styles.incomeTitle, { color: colors.text }]} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={[styles.incomeAmount, { color: colors.text }]}>
                  {formatMoney(item.amount, 'TRY', localeCode)}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: '#EF4444' }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('home.expenseTitle')}</Text>
          </View>
          <View style={[styles.amountPill, styles.expensePill]}>
            <Text style={[styles.amountPillText, styles.expenseText]}>
              -{formatMoney(expenseTotal, 'TRY', localeCode)}
            </Text>
          </View>
        </View>

        <View style={styles.expenseList}>
          {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
          {!loading && expenseBreakdown.length === 0 && (
            <Text style={[styles.muted, { color: colors.muted }]}>{t('home.noExpenseHint')}</Text>
          )}
          {expenseBreakdown.map((item) => {
            const name = item.category
              ? translateCategoryName(item.category.name, locale)
              : t('common.unknown');
            const iconColor = item.category?.color ?? colors.primary;
            const share = expenseTotal > 0 ? Math.round((item.amount / expenseTotal) * 100) : 0;
            return (
              <View key={item.categoryId} style={[styles.expenseRow, { backgroundColor: colors.card }]}>
                <View style={[styles.expenseIcon, { backgroundColor: alpha(iconColor, ICON_BG_OPACITY) }]}>
                  <Ionicons
                    name={resolveIconName(item.category?.icon)}
                    size={16}
                    color={iconColor}
                  />
                </View>
                <View style={styles.expenseInfo}>
                  <Text style={[styles.expenseTitle, { color: colors.text }]}>{name}</Text>
                  <Text style={[styles.expenseSubtitle, { color: colors.muted }]}>
                    {share}% {t('home.expenseLabel')}
                  </Text>
                </View>
                <View style={styles.expenseAmountBlock}>
                  <Text style={[styles.expenseAmount, { color: colors.text }]}>
                    -{formatMoney(item.amount, 'TRY', localeCode)}
                  </Text>
                  <Text style={[styles.expenseShare, { color: colors.muted }]}>%{share}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: '#10B981' }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('home.savingsGoalsTitle')}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/goals')}>
            <Text style={[styles.sectionLink, { color: colors.primary }]}>{t('home.viewAll')}</Text>
          </Pressable>
        </View>

        <View style={styles.goalList}>
          {activeGoals.length === 0 && (
            <Text style={[styles.muted, { color: colors.muted }]}>{t('home.goalEmptyHint')}</Text>
          )}
          {activeGoals.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.goalRow}>
                {activeGoals.slice(0, 6).map((goal, index) => {
                  const palette = goalCardPalette[index % goalCardPalette.length];
                  const progress = goal.target_amount > 0
                    ? Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100))
                    : 0;
                  const normalizedTitle = normalizeText(goal.title);
                  const matchedTemplate = goalTemplates.find((item) =>
                    normalizedTitle.includes(normalizeText(item.label))
                  );
                  const matchedCategory = goalCategoryPool.find((item) => {
                    const localized = translateCategoryName(item.name, locale);
                    return normalizedTitle.includes(normalizeText(localized));
                  });
                  const goalIconName = matchedTemplate?.icon
                    ?? (matchedCategory ? resolveIconName(matchedCategory.icon) : 'flag-outline');
                  const ringSize = 44;
                  const ringStroke = 4;
                  const ringRadius = (ringSize - ringStroke) / 2;
                  const ringCircumference = 2 * Math.PI * ringRadius;
                  const ringOffset = ringCircumference - (ringCircumference * progress) / 100;
                  return (
                    <Pressable
                      key={goal.id}
                      style={[styles.goalCard, { backgroundColor: palette.background }]}
                      onPress={() => router.push('/goals')}>
                      <View style={styles.goalCardTop}>
                        <View style={styles.goalIconWrap}>
                          <Ionicons name={goalIconName} size={18} color={palette.accent} />
                        </View>
                        <View style={styles.goalRingWrap}>
                          <Svg width={ringSize} height={ringSize}>
                            <Circle
                              cx={ringSize / 2}
                              cy={ringSize / 2}
                              r={ringRadius}
                              stroke={alpha(palette.accent, 0.2)}
                              strokeWidth={ringStroke}
                              fill="transparent"
                            />
                            <Circle
                              cx={ringSize / 2}
                              cy={ringSize / 2}
                              r={ringRadius}
                              stroke={palette.accent}
                              strokeWidth={ringStroke}
                              strokeLinecap="round"
                              strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                              strokeDashoffset={ringOffset}
                              fill="transparent"
                              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                            />
                          </Svg>
                          <View style={styles.goalRingCenter}>
                            <Text style={[styles.goalRingText, { color: palette.accent }]}>%{progress}</Text>
                          </View>
                        </View>
                      </View>
                      <Text style={styles.goalTitleText} numberOfLines={1}>
                        {goal.title}
                      </Text>
                      <View style={styles.goalDateRow}>
                        <Ionicons name="calendar-outline" size={12} color={palette.muted} />
                        <Text style={[styles.goalDateText, { color: palette.muted }]}>
                          {formatGoalTargetDate(goal.target_date, localeCode)}
                        </Text>
                      </View>
                      <View style={styles.goalAmountRow}>
                        <Text style={styles.goalAmount}>
                          {formatMoney(goal.current_amount, goal.currency, localeCode)}
                        </Text>
                        <Text style={[styles.goalTargetText, { color: palette.muted }]}>
                          {getGoalTargetLabel(localeCode)} {formatMoney(goal.target_amount, goal.currency, localeCode)}
                        </Text>
                      </View>
                      <View style={styles.goalActionsRow}>
                        <Pressable
                          style={[styles.goalQuickAdd, { borderColor: palette.accent }]}
                          onPress={(event) => {
                            event.stopPropagation();
                            openQuickAdd(goal);
                          }}>
                          <Ionicons name="add-circle" size={16} color={palette.accent} />
                          <Text style={[styles.goalQuickAddText, { color: palette.accent }]}>Hızlı Ekle</Text>
                        </Pressable>
                        <Pressable
                          style={[styles.goalMenuButton, { backgroundColor: palette.chip }]}
                          onPress={(event) => event.stopPropagation()}>
                          <Ionicons name="ellipsis-horizontal" size={16} color={palette.muted} />
                        </Pressable>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          )}
        </View>

      </View>
      </ScrollView>
      <Modal visible={showInsights} animationType="slide">
        <View style={[styles.insightBackdrop, { backgroundColor: colors.background }]}>
          <View style={[styles.insightSheet, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <View style={styles.insightHandle} />
            <View style={styles.insightHeader}>
              <View>
                <Text style={[styles.insightTitle, { color: colors.text }]}>
                  {t('home.insightsTitle')}
                </Text>
                <Text style={[styles.insightSubtitle, { color: colors.muted }]}>
                  {t('home.insightsSubtitle')}
                </Text>
              </View>
              <Pressable onPress={() => setShowInsights(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            <View style={styles.insightList}>
              <View style={[styles.insightRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.insightIcon, { backgroundColor: alpha(colors.primary, ICON_BG_OPACITY) }]}>
                  <Ionicons name="wallet-outline" size={16} color={colors.primary} />
                </View>
                <View style={styles.insightRowText}>
                  <Text style={[styles.insightLabel, { color: colors.muted }]}>{t('home.insightNet')}</Text>
                  <Text style={[styles.insightValue, { color: colors.text }]}>
                    {formatMoney(remaining, 'TRY', localeCode)}
                  </Text>
                </View>
              </View>
              <View style={[styles.insightRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.insightIcon, { backgroundColor: alpha('#F59E0B', ICON_BG_OPACITY) }]}>
                  <Ionicons name="flash-outline" size={16} color="#F59E0B" />
                </View>
                <View style={styles.insightRowText}>
                  <Text style={[styles.insightLabel, { color: colors.muted }]}>{t('home.insightDaily')}</Text>
                  <Text style={[styles.insightValue, { color: colors.text }]}>
                    {formatMoney(dailyAverage, 'TRY', localeCode)}
                  </Text>
                </View>
              </View>
              <View style={[styles.insightRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.insightIcon, { backgroundColor: alpha('#6366F1', ICON_BG_OPACITY) }]}>
                  <Ionicons name="pricetag-outline" size={16} color="#6366F1" />
                </View>
                <View style={styles.insightRowText}>
                  <Text style={[styles.insightLabel, { color: colors.muted }]}>{t('home.insightTopCategory')}</Text>
                  <Text style={[styles.insightValue, { color: colors.text }]} numberOfLines={1}>
                    {topExpenseName}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={showAdjust} transparent animationType="slide" onRequestClose={resetAdjust}>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={resetAdjust} />
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleGroup}>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>{t('goals.addFunds')}</Text>
                <Text style={[styles.sheetSubtitle, { color: colors.muted }]}>{t('goals.adjustSubtitle')}</Text>
              </View>
              <Pressable onPress={resetAdjust}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            {activeGoal && (
              <View style={styles.sheetMeta}>
                <Text style={[styles.sheetGoalTitle, { color: colors.text }]}>{activeGoal.title}</Text>
                <Text style={[styles.sheetGoalAmount, { color: colors.muted }]}>
                  {formatMoney(activeGoal.current_amount, activeGoal.currency, localeCode)} /{' '}
                  {formatMoney(activeGoal.target_amount, activeGoal.currency, localeCode)}
                </Text>
              </View>
            )}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.muted }]}>{t('goals.adjustAmountLabel')}</Text>
              <TextInput
                value={adjustText}
                onChangeText={handleAdjustChange}
                placeholder="0.00"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                style={[styles.input, { borderColor: colors.border, color: colors.text }]}
              />
              <Text style={[styles.helper, { color: colors.muted }]}>{formattedAdjust}</Text>
            </View>
            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={submitAdjust}>
              <Text style={styles.primaryButtonText}>{t('goals.addFunds')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 60,
  },
  stickyHeader: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    // shadowColor: '#0B0F14',
    // shadowOpacity: 0.08,
    // shadowRadius: 10,
    // shadowOffset: { width: 0, height: 6 },
    // elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  headerLogoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogo: {
    width: 124,
    height: 32,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    // shadowColor: '#000000',
    // shadowOpacity: 0.08,
    // shadowRadius: 8,
    // shadowOffset: { width: 0, height: 4 },
    // elevation: 2,
  },
  content: {
    paddingHorizontal: 14,
    gap: 12,
    paddingTop: 2,
  },
  heroCard: {
    borderRadius: 24,
    padding: 18,
    gap: 12,
    backgroundColor: '#12352E',
    shadowColor: '#0B0F14',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#19473D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#B9DCD2',
  },
  heroEye: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1A4A3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  heroAmountMain: {
    fontSize: 30,
    fontWeight: '800',
    color: '#F4FFFB',
  },
  heroAmountDecimal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#7BAA9E',
    marginLeft: 4,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#67E8C6',
  },
  heroMetaPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F5132',
  },
  heroMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A6C9BF',
  },
  incomeExpenseRow: {
    flexDirection: 'row',
    gap: 12,
  },
  incomeCardWrap: {
    flex: 1.1,
    borderRadius: 22,
    padding: 16,
    backgroundColor: '#F7FFFB',
    gap: 8,
  },
  incomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  incomeIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0F7EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomeMenu: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  incomeValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  incomeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#E6FBEF',
  },
  incomeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },
  incomeBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    marginTop: 8,
  },
  incomeBar: {
    width: 16,
    height: 18,
    borderRadius: 6,
    backgroundColor: '#DFF7EA',
  },
  incomeBarMid: {
    height: 26,
  },
  incomeBarTall: {
    height: 32,
  },
  incomeBarTallest: {
    height: 40,
  },
  expenseCardWrap: {
    flex: 0.9,
    borderRadius: 22,
    padding: 16,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  expenseColumn: {
    flex: 0.9,
    gap: 12,
  },
  expenseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  expenseTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  expenseIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF3E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  expenseSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  latestGoalCard: {
    borderRadius: 22,
    padding: 16,
    gap: 10,
  },
  latestGoalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  latestGoalLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  latestGoalPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  latestGoalPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  latestGoalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  latestGoalTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  latestGoalFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#0F5132',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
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
    fontSize: 16,
    fontWeight: '700',
  },
  sectionLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  amountPill: {
    backgroundColor: '#DBEAFE',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  amountPillText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '700',
  },
  expensePill: {
    backgroundColor: '#FEE2E2',
  },
  expenseText: {
    color: '#EF4444',
  },
  incomeGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  insightList: {
    gap: 10,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
  },
  insightIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightRowText: {
    flex: 1,
    gap: 4,
  },
  insightLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  insightValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  insightBackdrop: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  insightSheet: {
    borderWidth: 1,
    padding: 16,
    gap: 16,
    flex: 1,
  },
  insightHandle: {
    alignSelf: 'center',
    width: 48,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#CBD5F5',
    opacity: 0.6,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  insightSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  goalList: {
    gap: 10,
  },
  incomeCard: {
    flexBasis: '48%',
    borderRadius: 18,
    padding: 14,
    gap: 6,
    // shadowColor: '#0B0F14',
    // shadowOpacity: 0.04,
    // shadowRadius: 8,
    // shadowOffset: { width: 0, height: 4 },
    // elevation: 2,
  },
  incomeIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomeTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  incomeAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  expenseList: {
    gap: 10,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    padding: 12,
    gap: 10,
    // shadowColor: '#0B0F14',
    // shadowOpacity: 0.04,
    // shadowRadius: 8,
    // shadowOffset: { width: 0, height: 4 },
    // elevation: 1,
  },
  expenseIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseInfo: {
    flex: 1,
  },
  // expenseTitle: {
  //   fontSize: 13,
  //   fontWeight: '700',
  // },
  expenseSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  expenseAmountBlock: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 13,
    fontWeight: '700',
  },
  expenseShare: {
    fontSize: 11,
    marginTop: 2,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 8,
  },
  goalCard: {
    width: 220,
    borderRadius: 22,
    padding: 16,
    gap: 10,
  },
  goalCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  goalRingWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalRingCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalRingText: {
    fontSize: 11,
    fontWeight: '700',
  },
  goalTitleText: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  goalDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  goalDateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  goalAmountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  goalAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  goalTargetText: {
    fontSize: 12,
    fontWeight: '600',
  },
  goalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  goalQuickAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    flex: 1,
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  goalQuickAddText: {
    fontSize: 13,
    fontWeight: '700',
  },
  goalMenuButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 48,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#CBD5F5',
    opacity: 0.6,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  sheetTitleGroup: {
    gap: 4,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: 12,
  },
  sheetMeta: {
    gap: 4,
  },
  sheetGoalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetGoalAmount: {
    fontSize: 12,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '600',
  },
  helper: {
    fontSize: 12,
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
  muted: {
    fontSize: 12,
  },
});
