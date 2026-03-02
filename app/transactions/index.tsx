import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { deleteTransaction, fetchTransactionsByMonth } from '@/store/slices/transactionsSlice';
import { Category, Transaction } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { endOfMonthTs, startOfMonthTs } from '@/utils/dates';
import { formatMoney } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function TransactionsIndex() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const transactions = useAppSelector((state) => state.transactions.items);
  const categories = useAppSelector((state) => state.categories.items);
  const loading = useAppSelector((state) => state.transactions.loading);
  const [activeTransaction, setActiveTransaction] = useState<Transaction | null>(null);
  const [showActions, setShowActions] = useState(false);

  const now = Date.now();
  const monthStart = startOfMonthTs(now);
  const monthEnd = endOfMonthTs(now);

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

  const alpha = (hexColor: string, opacity: number): string => {
    if (!hexColor.startsWith('#') || hexColor.length !== 7) {
      return hexColor;
    }
    const o = Math.max(0, Math.min(1, opacity));
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${o})`;
  };

  const closeActions = () => {
    setShowActions(false);
    setActiveTransaction(null);
  };

  const confirmDelete = () => {
    if (!activeTransaction) {
      return;
    }
    Alert.alert(t('transactions.deleteTitle'), t('transactions.deletePrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await dispatch(deleteTransaction(activeTransaction.id)).unwrap();
            closeActions();
          } catch (error) {
            Alert.alert(t('common.error'), t('transactions.deleteFailed'));
          }
        },
      },
    ]);
  };

  const goToEdit = () => {
    if (!activeTransaction) {
      return;
    }
    closeActions();
    router.push(`/transactions/edit/${activeTransaction.id}`);
  };

  useEffect(() => {
    dispatch(fetchCategories())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('categories.loadFailed')));
    dispatch(fetchTransactionsByMonth({ monthStart, monthEnd }))
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('transactions.loadFailed')));
  }, [dispatch, monthEnd, monthStart]);

  return (
    <>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: insets.top + 12 },
        ]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{t('transactions.title')}</Text>
          <Pressable
            style={[styles.addButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/(tabs)/add')}>
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addButtonText}>{t('transactions.add')}</Text>
          </Pressable>
        </View>

        <Text style={[styles.subtitle, { color: colors.muted }]}>{t('transactions.thisMonth')}</Text>

        {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
        {!loading && transactions.length === 0 && (
          <Text style={[styles.muted, { color: colors.muted }]}>{t('transactions.empty')}</Text>
        )}

        <View style={styles.list}>
          {transactions.map((item) => {
            const category = categoryMap.get(item.category_id);
            const isExpense = item.type === 'expense';
            const amountText = formatMoney(item.amount, item.currency || 'TRY');
            const iconColor = category?.color ?? colors.primary;
            return (
              <Pressable
                key={item.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => {
                  setActiveTransaction(item);
                  setShowActions(true);
                }}>
                <View style={styles.cardLeft}>
                  <View style={[styles.cardIcon, { borderColor: iconColor }]}>
                    <Ionicons name={resolveIconName(category?.icon)} size={18} color={iconColor} />
                  </View>
                  <View style={styles.cardMeta}>
                    <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
                      {category ? translateCategoryName(category.name, locale) : t('common.unknown')}
                    </Text>
                    <Text style={[styles.cardSubtitle, { color: colors.muted }]}>
                      {new Date(item.date).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.amount,
                    { color: isExpense ? colors.expense : colors.positive },
                  ]}>
                  {isExpense ? '-' : '+'}
                  {amountText}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Modal visible={showActions} transparent animationType="slide" onRequestClose={closeActions}>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeActions} />
          {activeTransaction && (
            <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View
                  style={[
                    styles.sheetIcon,
                    {
                      backgroundColor: alpha(
                        categoryMap.get(activeTransaction.category_id)?.color ?? colors.primary,
                        0.18
                      ),
                    },
                  ]}>
                  <Ionicons
                    name={resolveIconName(categoryMap.get(activeTransaction.category_id)?.icon)}
                    size={18}
                    color={categoryMap.get(activeTransaction.category_id)?.color ?? colors.primary}
                  />
                </View>
                <View style={styles.sheetMeta}>
                  <Text style={[styles.sheetTitle, { color: colors.text }]}>
                    {categoryMap.get(activeTransaction.category_id)
                      ? translateCategoryName(
                          categoryMap.get(activeTransaction.category_id)?.name ?? '',
                          locale
                        )
                      : t('common.unknown')}
                  </Text>
                  <Text style={[styles.sheetSubtitle, { color: colors.muted }]}>
                    {new Date(activeTransaction.date).toLocaleDateString(
                      locale === 'tr' ? 'tr-TR' : 'en-US'
                    )}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.sheetAmount,
                    {
                      color:
                        activeTransaction.type === 'expense' ? colors.expense : colors.positive,
                    },
                  ]}>
                  {activeTransaction.type === 'expense' ? '-' : '+'}
                  {formatMoney(activeTransaction.amount, activeTransaction.currency || 'TRY')}
                </Text>
              </View>

              <View style={styles.sheetActions}>
                <Pressable style={[styles.actionButton, { borderColor: colors.border }]} onPress={goToEdit}>
                  <Ionicons name="create-outline" size={20} color={colors.text} />
                  <Text style={[styles.actionText, { color: colors.text }]}>
                    {t('transactions.editAction')}
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.actionButton, { borderColor: colors.border }]}
                  onPress={confirmDelete}>
                  <Ionicons name="trash-outline" size={20} color={colors.expense} />
                  <Text style={[styles.actionText, { color: colors.expense }]}>
                    {t('common.delete')}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  muted: {
    fontSize: 13,
  },
  list: {
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  cardMeta: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardSubtitle: {
    fontSize: 12,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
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
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 10,
    gap: 16,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 48,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#CBD5F5',
    opacity: 0.7,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sheetIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetMeta: {
    flex: 1,
    gap: 4,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: 12,
  },
  sheetAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
