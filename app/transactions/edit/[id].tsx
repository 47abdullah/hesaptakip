import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { fetchTransactionById, updateTransaction } from '@/store/slices/transactionsSlice';
import { TransactionType } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { formatMoney, parseMoneyInput } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function TransactionEdit() {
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

  const [type, setType] = useState<TransactionType>('expense');
  const [amountText, setAmountText] = useState('');
  const [amountValue, setAmountValue] = useState(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [dateTs, setDateTs] = useState(Date.now());
  const [saving, setSaving] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  const resolveIconName = (icon?: string | null): keyof typeof Ionicons.glyphMap => {
    if (!icon) {
      return 'pricetag';
    }
    return icon in Ionicons.glyphMap ? (icon as keyof typeof Ionicons.glyphMap) : 'pricetag';
  };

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
          return;
        }
        setType(tx.type);
        setAmountText(String(tx.amount));
        setAmountValue(tx.amount);
        setSelectedCategoryId(tx.category_id);
        setNote(tx.note ?? '');
        setDateTs(tx.date);
      } catch (error) {
        Alert.alert(t('common.error'), t('transactions.loadDetailFailed'));
      }
    };
    load();
  }, [dispatch, transactionId]);

  const filteredCategories = useMemo(
    () => categories.filter((item) => item.kind === type),
    [categories, type]
  );

  const formattedPreview = useMemo(() => formatMoney(amountValue || 0, 'TRY'), [amountValue]);

  const isValid = amountValue > 0 && !!selectedCategoryId && !saving;

  const openDateSelector = () => {
    const today = Date.now();
    const yesterday = today - 24 * 60 * 60 * 1000;
    Alert.alert(t('common.selectDate'), '', [
      { text: t('common.today'), onPress: () => setDateTs(today) },
      { text: t('common.yesterday'), onPress: () => setDateTs(yesterday) },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };

  const handleSave = async () => {
    if (!transactionId || !isValid || !selectedCategoryId) {
      return;
    }
    setSaving(true);
    try {
      await dispatch(
        updateTransaction({
          id: transactionId,
          updates: {
            type,
            amount: amountValue,
            currency: 'TRY',
            category_id: selectedCategoryId,
            note: note.trim() ? note.trim() : null,
            date: dateTs,
          },
        })
      ).unwrap();
      Alert.alert(t('common.save'), t('transactions.saved'));
      router.replace(`/transactions/${transactionId}`);
    } catch (error) {
      Alert.alert(t('common.error'), t('transactions.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  if (!transaction) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: insets.top + 12 },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable
            style={[styles.backButton, { borderColor: colors.border, backgroundColor: colors.card }]}
            onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{t('transactions.editTitle')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.segmented, { backgroundColor: colors.background }]}>
            <Pressable
              style={[
                styles.segmentedItem,
                type === 'expense' && styles.segmentedItemActive,
                type === 'expense' && { borderColor: colors.expense },
              ]}
              onPress={() => {
                setType('expense');
                setSelectedCategoryId(null);
              }}>
              <Ionicons name="arrow-up-circle" size={18} color={colors.expense} />
              <Text
                style={[
                  styles.segmentedText,
                  { color: colors.muted },
                  type === 'expense' && styles.segmentedTextActive,
                  type === 'expense' && { color: colors.text },
                ]}>
                {t('transactions.expense')}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.segmentedItem,
                type === 'income' && styles.segmentedItemActive,
                type === 'income' && { borderColor: colors.positive },
              ]}
              onPress={() => {
                setType('income');
                setSelectedCategoryId(null);
              }}>
              <Ionicons name="arrow-down-circle" size={18} color={colors.positive} />
              <Text
                style={[
                  styles.segmentedText,
                  { color: colors.muted },
                  type === 'income' && styles.segmentedTextActive,
                  type === 'income' && { color: colors.text },
                ]}>
                {t('transactions.income')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.amountBox}>
            <Text style={[styles.amountLabel, { color: colors.muted }]}>{t('transactions.amount')}</Text>
            <TextInput
              value={amountText}
              onChangeText={(text) => {
                setAmountText(text);
                setAmountValue(parseMoneyInput(text));
              }}
              placeholder="0"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={[styles.amountInput, { color: colors.text }]}
            />
            <Text style={[styles.amountPreview, { color: colors.muted }]}>{formattedPreview}</Text>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('transactions.category')}</Text>
          <Pressable
            style={[styles.categorySelector, { borderColor: colors.border }]}
            onPress={() => setShowCategoryPicker(true)}>
            <Text style={[styles.categorySelectorText, { color: colors.text }]}>
              {selectedCategoryId
                ? translateCategoryName(
                    filteredCategories.find((item) => item.id === selectedCategoryId)?.name ?? '',
                    locale
                  )
                : t('transactions.category')}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.muted} />
          </Pressable>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('transactions.date')}</Text>
          <Pressable style={styles.dateButton} onPress={openDateSelector}>
            <Ionicons name="calendar" size={18} color={colors.muted} />
            <Text style={[styles.dateText, { color: colors.text }]}>
              {new Date(dateTs).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')}
            </Text>
          </Pressable>
        </View>

        <Pressable
          style={[
            styles.saveButton,
            { backgroundColor: colors.primary },
            !isValid && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={!isValid}>
          <Text style={styles.saveButtonText}>
            {saving ? t('common.saving') : t('common.save')}
          </Text>
        </Pressable>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('transactions.note')}</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('transactions.notePlaceholder')}
            placeholderTextColor={colors.muted}
            style={[
              styles.noteInput,
              { borderColor: colors.border, backgroundColor: colors.background, color: colors.text },
            ]}
            multiline
          />
        </View>
      </ScrollView>

      <Modal visible={showCategoryPicker} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowCategoryPicker(false)} />
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t('transactions.category')}</Text>
              <Pressable onPress={() => setShowCategoryPicker(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalGrid}>
              {filteredCategories.map((item) => {
                const selected = item.id === selectedCategoryId;
                return (
                  <Pressable
                    key={item.id}
                    style={[
                      styles.modalItem,
                      { borderColor: selected ? colors.primary : colors.border },
                    ]}
                    onPress={() => {
                      setSelectedCategoryId(item.id);
                      setShowCategoryPicker(false);
                    }}>
                    <View style={[styles.modalIcon, { backgroundColor: item.color ?? colors.primary }]}>
                      <Ionicons name={resolveIconName(item.icon)} size={16} color="#FFFFFF" />
                    </View>
                    <Text style={[styles.modalItemText, { color: colors.text }]}>
                      {translateCategoryName(item.name, locale)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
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
    paddingBottom: 32,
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
  card: {
    borderRadius: 20,
    padding: 16,
    gap: 14,
    borderWidth: 1,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 6,
    gap: 10,
  },
  segmentedItem: {
    flex: 1,
    paddingVertical: 10,
    gap: 6,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentedItemActive: {
    backgroundColor: 'transparent',
  },
  segmentedText: {
    fontSize: 14,
    fontWeight: '600',
  },
  segmentedTextActive: {
    color: '#FFFFFF',
  },
  amountBox: {
    gap: 8,
  },
  amountLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  amountInput: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
  },
  amountPreview: {
    fontSize: 14,
  },
  section: {
    gap: 12,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  categorySelector: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categorySelectorText: {
    fontSize: 15,
    fontWeight: '600',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '600',
  },
  noteInput: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    textAlignVertical: 'top',
  },
  saveButton: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    gap: 16,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalItem: {
    width: '47%',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalItemText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
