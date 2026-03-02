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

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { createTransaction } from '@/store/slices/transactionsSlice';
import { TransactionType } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { formatMoney, parseMoneyInput } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function Add() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const [type, setType] = useState<TransactionType>('expense');
  const [amountText, setAmountText] = useState('');
  const [amountValue, setAmountValue] = useState(0);
  const categories = useAppSelector((state) => state.categories.items);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [dateTs, setDateTs] = useState(Date.now());
  const [isSaving, setIsSaving] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  const resolveIconName = (icon?: string | null): keyof typeof Ionicons.glyphMap => {
    if (!icon) {
      return 'pricetag';
    }
    return icon in Ionicons.glyphMap ? (icon as keyof typeof Ionicons.glyphMap) : 'pricetag';
  };

  useEffect(() => {
    if (params.type === 'income' || params.type === 'expense') {
      setType(params.type);
    }
  }, [params.type]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        await dispatch(fetchCategories()).unwrap();
      } catch (error) {
        if (mounted) {
          Alert.alert(t('common.error'), t('add.categoriesLoadFailed'));
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [dispatch]);

  useEffect(() => {
    // T\u00fcr de\u011fi\u015fince yanl\u0131\u015f kategori kayd\u0131n\u0131 \u00f6nlemek i\u00e7in se\u00e7imi s\u0131f\u0131rla.
    setSelectedCategoryId(null);
  }, [type]);

  const filteredCategories = useMemo(
    () => categories.filter((item) => item.kind === type),
    [categories, type]
  );
  const selectedCategory = useMemo(
    () => filteredCategories.find((item) => item.id === selectedCategoryId) ?? null,
    [filteredCategories, selectedCategoryId]
  );

  const formattedPreview = useMemo(() => {
    if (!amountValue) {
      return formatMoney(0, 'TRY');
    }
    return formatMoney(amountValue, 'TRY');
  }, [amountValue]);

  const isValid = amountValue > 0 && !!selectedCategoryId && !isSaving;

  const handleAmountChange = (text: string) => {
    setAmountText(text);
    setAmountValue(parseMoneyInput(text));
  };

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
    if (!isValid || !selectedCategoryId) {
      return;
    }

    setIsSaving(true);
    try {
      await dispatch(
        createTransaction({
          type,
          amount: amountValue,
          currency: 'TRY',
          category_id: selectedCategoryId,
          note: note.trim() ? note.trim() : null,
          date: dateTs,
        })
      ).unwrap();
      Alert.alert(t('common.save'), t('add.saved'));
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert(t('common.error'), t('add.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{t('add.title')}</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>{t('add.subtitle')}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.segmented, { backgroundColor: colors.background }]}>
            <Pressable
              style={[
                styles.segmentedItem,
                type === 'expense' && styles.segmentedItemActive,
                type === 'expense' && { borderColor: colors.expense },
              ]}
              onPress={() => setType('expense')}>
              <Ionicons name="arrow-up-circle" size={18} color={colors.expense} />
              <Text
                style={[
                  styles.segmentedText,
                  { color: colors.muted },
                  type === 'expense' && styles.segmentedTextActive,
                  type === 'expense' && { color: colors.text },
                ]}>
                {t('add.expense')}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.segmentedItem,
                type === 'income' && styles.segmentedItemActive,
                type === 'income' && { borderColor: colors.positive },
              ]}
              onPress={() => setType('income')}>
              <Ionicons name="arrow-down-circle" size={18} color={colors.positive} />
              <Text
                style={[
                  styles.segmentedText,
                  { color: colors.muted },
                  type === 'income' && styles.segmentedTextActive,
                  type === 'income' && { color: colors.text },
                ]}>
                {t('add.income')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.amountBox}>
            <Text style={[styles.amountLabel, { color: colors.muted }]}>{t('add.amount')}</Text>
            <TextInput
              value={amountText}
              onChangeText={handleAmountChange}
              placeholder="0"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={[styles.amountInput, { color: colors.text }]}
            />
            <Text style={[styles.amountPreview, { color: colors.muted }]}>{formattedPreview}</Text>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('add.category')}</Text>
            <Pressable onPress={() => router.push('/categories/new')}>
              <Text style={[styles.sectionLink, { color: colors.primary }]}>{t('add.newCategory')}</Text>
            </Pressable>
          </View>
          <Pressable
            style={[styles.categorySelector, { borderColor: colors.border }]}
            onPress={() => setShowCategoryPicker(true)}>
            <View style={styles.categoryContent}>
              {selectedCategory ? (
                <>
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: selectedCategory.color ?? colors.primary },
                    ]}>
                    <Ionicons name={resolveIconName(selectedCategory.icon)} size={16} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.categorySelectorText, { color: colors.text }]}>
                    {translateCategoryName(selectedCategory.name, locale)}
                  </Text>
                </>
              ) : (
                <Text style={[styles.categorySelectorText, { color: colors.text }]}>
                  {t('add.category')}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-down" size={18} color={colors.muted} />
          </Pressable>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('add.date')}</Text>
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
            {isSaving ? t('common.saving') : t('common.save')}
          </Text>
        </Pressable>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('add.note')}</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('add.notePlaceholder')}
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
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t('add.category')}</Text>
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
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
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
    color: '#94A3B8',
  },
  amountInput: {
    fontSize: 26,
    fontWeight: '700',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  amountPreview: {
    fontSize: 14,
    color: '#64748B',
  },
  section: {
    gap: 12,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '600',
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
  categoryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: '#E2E8F0',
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
