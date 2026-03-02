import React, { useEffect, useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { deleteTransaction, fetchTransactionById } from '@/store/slices/transactionsSlice';
import { translateCategoryName } from '@/utils/categoryNames';
import { formatMoney } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function TransactionDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const transactionId = Array.isArray(id) ? id[0] : id;

  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const transaction = useAppSelector((state) => state.transactions.current);
  const categories = useAppSelector((state) => state.categories.items);
  const loading = useAppSelector((state) => state.transactions.loading);

  useEffect(() => {
    const load = async () => {
      if (!transactionId) {
        return;
      }
      try {
        const tx = await dispatch(fetchTransactionById(transactionId)).unwrap();
        await dispatch(fetchCategories()).unwrap();
        if (!tx) {
          Alert.alert(t('common.error'), t('transactions.notFound'));
        }
      } catch (error) {
        Alert.alert(t('common.error'), t('transactions.loadDetailFailed'));
      }
    };
    load();
  }, [dispatch, transactionId]);

  const category = useMemo(() => {
    if (!transaction) {
      return null;
    }
    return categories.find((item) => item.id === transaction.category_id) ?? null;
  }, [categories, transaction]);

  const handleDelete = async () => {
    if (!transactionId) {
      return;
    }
    Alert.alert(t('transactions.deleteTitle'), t('transactions.deletePrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await dispatch(deleteTransaction(transactionId)).unwrap();
            router.replace('/transactions');
          } catch (error) {
            Alert.alert(t('common.error'), t('transactions.deleteFailed'));
          }
        },
      },
    ]);
  };

  if (!transaction || loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>
      </View>
    );
  }

  const isExpense = transaction.type === 'expense';
  const amountText = formatMoney(transaction.amount, transaction.currency || 'TRY');
  const categoryName = category
    ? translateCategoryName(category.name, locale)
    : t('common.unknown');

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.header}>
        <Pressable
          style={[styles.backButton, { borderColor: colors.border, backgroundColor: colors.card }]}
          onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={18} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('transactions.detailTitle')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={[styles.amountCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.amountLabel, { color: colors.muted }]}>{t('transactions.amount')}</Text>
        <Text style={[styles.amountValue, { color: isExpense ? colors.expense : colors.positive }]}>
          {isExpense ? '-' : '+'}
          {amountText}
        </Text>
        <View style={[styles.typePill, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Ionicons
            name={isExpense ? 'arrow-up-circle' : 'arrow-down-circle'}
            size={14}
            color={isExpense ? colors.expense : colors.positive}
          />
          <Text style={[styles.typePillText, { color: colors.text }]}>
            {isExpense ? t('transactions.expense') : t('transactions.income')}
          </Text>
        </View>
      </View>

      <View style={styles.detailList}>
        <View style={[styles.detailCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.detailLabel, { color: colors.muted }]}>{t('transactions.category')}</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>{categoryName}</Text>
        </View>
        <View style={[styles.detailCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.detailLabel, { color: colors.muted }]}>{t('transactions.date')}</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            {new Date(transaction.date).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')}
          </Text>
        </View>
        <View style={[styles.detailCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.detailLabel, { color: colors.muted }]}>{t('transactions.note')}</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            {transaction.note?.trim() ? transaction.note : t('transactions.noteEmpty')}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={[styles.editButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push(`/transactions/edit/${transaction.id}`)}>
          <Text style={styles.editButtonText}>{t('transactions.editAction')}</Text>
        </Pressable>
        <Pressable
          style={[styles.deleteButton, { borderColor: colors.expense }]}
          onPress={handleDelete}>
          <Text style={[styles.deleteButtonText, { color: colors.expense }]}>{t('common.delete')}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    padding: 24,
  },
  muted: {
    fontSize: 13,
  },
  container: {
    padding: 24,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSpacer: {
    width: 38,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  amountCard: {
    borderRadius: 20,
    padding: 18,
    gap: 10,
    borderWidth: 1,
  },
  amountLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  amountValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  typePillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailList: {
    gap: 12,
  },
  detailCard: {
    borderRadius: 16,
    padding: 14,
    gap: 6,
    borderWidth: 1,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  actions: {
    gap: 10,
    marginTop: 6,
  },
  editButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
