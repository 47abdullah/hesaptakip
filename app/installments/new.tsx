import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker/src/datetimepicker';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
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
import { createInstallmentPlan } from '@/store/slices/installmentsSlice';
import { translateCategoryName } from '@/utils/categoryNames';
import { parseMoneyInput } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function InstallmentsNew() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const locale = useAppSelector((state) => state.settings.locale);
  const categories = useAppSelector((state) => state.categories.items);
  const loading = useAppSelector((state) => state.installments.loading);
  const isDark = theme === 'dark';

  const [amountText, setAmountText] = useState('');
  const [amountValue, setAmountValue] = useState(0);
  const [installments, setInstallments] = useState(12);
  const [startDate, setStartDate] = useState(Date.now());
  const [title, setTitle] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [showInstallmentsPicker, setShowInstallmentsPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const localeTag = locale === 'tr' ? 'tr-TR' : 'en-US';
  const expenseCategories = useMemo(
    () => categories.filter((item) => item.kind === 'expense'),
    [categories]
  );
  const quickCategories = useMemo(() => expenseCategories.slice(0, 6), [expenseCategories]);

  useEffect(() => {
    dispatch(fetchCategories()).catch(() => undefined);
  }, [dispatch]);

  const monthlyPayment = useMemo(() => {
    if (!installments || amountValue <= 0) {
      return 0;
    }
    return Math.round(amountValue / installments);
  }, [amountValue, installments]);
  const formattedMonthly = useMemo(
    () => new Intl.NumberFormat(localeTag, { maximumFractionDigits: 0 }).format(monthlyPayment || 0),
    [monthlyPayment, localeTag]
  );

  const activeChipBg = isDark ? '#1E293B' : '#EEF2FF';
  const activeChipBorder = isDark ? colors.primary : '#B8C4FF';
  const summaryBg = isDark ? '#1E293B' : '#F1F4FF';
  const summaryBorder = isDark ? '#334155' : '#C7D2FE';
  const notifyIconBg = isDark ? '#3F1D1D' : '#FEE2E2';

  const handleAmountChange = (text: string) => {
    setAmountText(text);
    setAmountValue(parseMoneyInput(text, localeTag));
  };

  const handleDateChange = (event: { type: string }, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'dismissed') {
      return;
    }
    if (selected) {
      setStartDate(selected.getTime());
    }
  };

  const resolveIconName = (icon?: string | null): keyof typeof Ionicons.glyphMap => {
    if (!icon) {
      return 'pricetag';
    }
    return icon in Ionicons.glyphMap ? (icon as keyof typeof Ionicons.glyphMap) : 'pricetag';
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('installments.titleRequired'));
      return;
    }
    if (amountValue <= 0) {
      Alert.alert(t('common.error'), t('installments.amountRequired'));
      return;
    }
    if (!selectedCategoryId) {
      Alert.alert(t('common.error'), t('installments.categoryRequired'));
      return;
    }

    setIsSaving(true);
    try {
      await dispatch(
        createInstallmentPlan({
          title: title.trim(),
          total_amount: amountValue,
          currency: 'TRY',
          category_id: selectedCategoryId,
          start_date: startDate,
          installment_count: installments,
          monthly_amount: monthlyPayment,
          remind_days_before: 3,
          is_active: 1,
        })
      ).unwrap();
      Alert.alert(t('common.save'), t('common.save'));
      router.push('/installments');
    } catch (error) {
      Alert.alert(t('common.error'), t('installments.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.text }]}>{t('installments.addTitle')}</Text>
        <View style={styles.topSpacer} />
      </View>

      <Text style={[styles.heroSubtitle, { color: colors.muted }]}>
        {t('installments.newPlanSubtitle')}
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}>
        {quickCategories.map((category) => {
          const active = category.id === selectedCategoryId;
          return (
            <Pressable
              key={category.id}
              style={[
                styles.chip,
                { borderColor: colors.border, backgroundColor: colors.card },
                active && { borderColor: activeChipBorder, backgroundColor: activeChipBg },
              ]}
              onPress={() => {
                setSelectedCategoryId(category.id);
                if (!title.trim()) {
                  setTitle(t('installments.sampleProduct'));
                }
              }}>
              <Ionicons
                name={resolveIconName(category.icon)}
                size={18}
                color={active ? colors.primary : colors.muted}
              />
              <Text style={[styles.chipText, { color: active ? colors.primary : colors.text }]}>
                {translateCategoryName(category.name, locale)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardSection}>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>{t('installments.titleLabel')}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={t('installments.titlePlaceholder')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
          />
        </View>

        <View style={styles.cardSection}>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>
            {t('installments.totalAmount')}
          </Text>
          <View style={styles.amountRow}>
            <TextInput
              value={amountText}
              onChangeText={handleAmountChange}
              placeholder="0"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={[styles.amountInput, { color: colors.text }]}
            />
            <Text style={[styles.amountCurrency, { color: colors.muted }]}>TL</Text>
          </View>
        </View>

        <View style={styles.splitRow}>
          <View style={styles.splitItem}>
            <Text style={[styles.sectionLabel, { color: colors.muted }]}>
              {t('installments.installmentsCount')}
            </Text>
            <Pressable
              style={[styles.selector, { backgroundColor: colors.background }]}
              onPress={() => setShowInstallmentsPicker(true)}>
              <Text style={[styles.selectorText, { color: colors.text }]}>
                {installments} {t('installments.installmentUnit')}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.muted} />
            </Pressable>
          </View>
          <View style={styles.splitItem}>
            <Text style={[styles.sectionLabel, { color: colors.muted }]}>
              {t('installments.startDate')}
            </Text>
            <Pressable
              style={[styles.selector, { backgroundColor: colors.background }]}
              onPress={() => setShowDatePicker(true)}>
              <Text style={[styles.selectorText, { color: colors.text }]}>
                {new Date(startDate).toLocaleDateString(localeTag)}
              </Text>
              <Ionicons name="calendar-outline" size={16} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        <View style={styles.cardSection}>
          <Pressable
            style={[styles.selector, { backgroundColor: colors.background }]}
            onPress={() => setShowCategoryPicker(true)}>
            <View style={styles.categoryContent}>
              {selectedCategoryId ? (
                <>
                  <View
                    style={[
                      styles.categoryIcon,
                      {
                        backgroundColor:
                          expenseCategories.find((item) => item.id === selectedCategoryId)?.color ??
                          colors.primary,
                      },
                    ]}>
                    <Ionicons
                      name={resolveIconName(
                        expenseCategories.find((item) => item.id === selectedCategoryId)?.icon
                      )}
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                  <Text style={[styles.selectorText, { color: colors.text }]}>
                    {translateCategoryName(
                      expenseCategories.find((item) => item.id === selectedCategoryId)?.name ?? '',
                      locale
                    )}
                  </Text>
                </>
              ) : (
                <Text style={[styles.selectorText, { color: colors.text }]}>
                {t('recurring.categoryPlaceholder')}
              </Text>
            )}
          </View>
          <Ionicons name="chevron-down" size={16} color={colors.muted} />
          </Pressable>
        </View>

        <View style={[styles.summaryCard, { borderColor: summaryBorder, backgroundColor: summaryBg }]}>
          <View>
            <Text style={[styles.summaryLabel, { color: colors.primary }]}>
              {t('installments.monthlyPayment')}
            </Text>
            <Text style={[styles.summarySub, { color: colors.muted }]}>
              {t('installments.autoCalculated')}
            </Text>
          </View>
          <Text style={[styles.summaryAmount, { color: colors.primary }]}>{formattedMonthly} TL</Text>
        </View>
      </View>

      <View style={[styles.notifyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.notifyIcon, { backgroundColor: notifyIconBg }]}>
          <Ionicons name="notifications-outline" size={16} color={colors.expense} />
        </View>
        <View style={styles.notifyText}>
          <Text style={[styles.notifyTitle, { color: colors.muted }]}>{t('installments.notifySample')}</Text>
          <Text style={[styles.notifyBody, { color: colors.text }]}>
            {t('installments.notifyText', { amount: formattedMonthly, count: 5 })}
          </Text>
        </View>
      </View>

      <Pressable
        style={[styles.bottomButton, { backgroundColor: colors.primary }]}
        onPress={handleSave}
        disabled={isSaving || loading}>
        <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
        <Text style={styles.bottomButtonText}>{t('installments.createAction')}</Text>
      </Pressable>

      <Modal visible={showInstallmentsPicker} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowInstallmentsPicker(false)} />
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t('installments.installmentsCount')}
            </Text>
            <View style={styles.modalGrid}>
              {[6, 9, 12, 18, 24].map((count) => (
                <Pressable
                  key={count}
                  style={[
                    styles.modalChip,
                    { borderColor: colors.border },
                    count === installments && { borderColor: colors.primary },
                  ]}
                  onPress={() => {
                    setInstallments(count);
                    setShowInstallmentsPicker(false);
                  }}>
                  <Text style={[styles.modalChipText, { color: colors.text }]}>
                    {count} {t('installments.installmentUnit')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {showDatePicker && (
        <Modal visible transparent animationType="slide">
          <View style={styles.modalBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowDatePicker(false)} />
            <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.modalHandle} />
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t('installments.startDate')}</Text>
              <DateTimePicker
                value={new Date(startDate)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
              />
              {Platform.OS === 'ios' && (
                <Pressable
                  style={[styles.primaryButton, { backgroundColor: colors.primary }]}
                  onPress={() => setShowDatePicker(false)}>
                  <Text style={styles.primaryButtonText}>{t('common.save')}</Text>
                </Pressable>
              )}
            </View>
          </View>
        </Modal>
      )}

      <Modal visible={showCategoryPicker} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowCategoryPicker(false)} />
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('recurring.categoryLabel')}</Text>
            <ScrollView contentContainerStyle={styles.modalGrid}>
              {expenseCategories.map((item) => (
                <Pressable
                  key={item.id}
                  style={[styles.modalChip, { borderColor: colors.border }]}
                  onPress={() => {
                    setSelectedCategoryId(item.id);
                    if (!title.trim()) {
                      setTitle(t('installments.sampleProduct'));
                    }
                    setShowCategoryPicker(false);
                  }}>
                  <View style={[styles.categoryIcon, { backgroundColor: item.color ?? colors.primary }]}>
                    <Ionicons name={resolveIconName(item.icon)} size={16} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.modalChipText, { color: colors.text }]}>
                    {translateCategoryName(item.name, locale)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 20,
    paddingBottom: 32,
  },
  topBar: {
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
  topTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  topSpacer: {
    width: 36,
  },
  heroSubtitle: {
    fontSize: 14,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: 26,
    padding: 18,
    gap: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  cardSection: {
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountInput: {
    fontSize: 26,
    fontWeight: '700',
  },
  amountCurrency: {
    fontSize: 16,
    fontWeight: '700',
  },
  splitRow: {
    flexDirection: 'row',
    gap: 12,
  },
  splitItem: {
    flex: 1,
    gap: 8,
  },
  selector: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorText: {
    fontSize: 14,
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  summarySub: {
    fontSize: 12,
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: '700',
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
  notifyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notifyIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifyText: {
    flex: 1,
    gap: 4,
  },
  notifyTitle: {
    fontSize: 12,
  },
  notifyBody: {
    fontSize: 13,
    fontWeight: '600',
  },
  bottomButton: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  bottomButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 16,
    maxHeight: '70%',
  },
  modalHandle: {
    alignSelf: 'center',
    width: 48,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#CBD5F5',
    opacity: 0.6,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalChip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  modalChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalList: {
    gap: 10,
    paddingBottom: 20,
  },
  modalListItem: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  modalListText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
