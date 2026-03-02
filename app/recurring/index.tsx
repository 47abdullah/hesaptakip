import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  createRecurringRule,
  deleteRecurringRule,
  fetchRecurringRules,
  toggleRecurringRule,
  updateRecurringRule,
} from '@/store/slices/recurringSlice';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { Category, RecurringRule } from '@/types/models';
import { translateCategoryName } from '@/utils/categoryNames';
import { formatMoney, parseMoneyInput } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

type TemplateItem = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

export default function RecurringIndex() {
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const categories = useAppSelector((state) => state.categories.items);
  const rules = useAppSelector((state) => state.recurring.rules);
  const loading = useAppSelector((state) => state.recurring.loading);

  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [amountValue, setAmountValue] = useState(0);
  const [dueDay, setDueDay] = useState(5);
  const [dueDayText, setDueDayText] = useState('5');
  const [remindDays, setRemindDays] = useState(3);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const isEditing = !!editingRuleId;

  const expenseCategories = useMemo(
    () => categories.filter((item) => item.kind === 'expense'),
    [categories]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((item) => map.set(item.id, item));
    return map;
  }, [categories]);

  const templates: TemplateItem[] = useMemo(
    () => [
      { key: 'electricity', label: t('recurring.templateElectricity'), icon: 'flash-outline' },
      { key: 'water', label: t('recurring.templateWater'), icon: 'water-outline' },
      { key: 'internet', label: t('recurring.templateInternet'), icon: 'wifi-outline' },
      { key: 'rent', label: t('recurring.templateRent'), icon: 'home-outline' },
      { key: 'phone', label: t('recurring.templatePhone'), icon: 'call-outline' },
      { key: 'credit', label: t('recurring.templateCreditCard'), icon: 'card-outline' },
      { key: 'gas', label: t('recurring.templateGas'), icon: 'flame-outline' },
      { key: 'insurance', label: t('recurring.templateInsurance'), icon: 'shield-checkmark-outline' },
      { key: 'streaming', label: t('recurring.templateStreaming'), icon: 'tv-outline' },
      { key: 'gym', label: t('recurring.templateGym'), icon: 'barbell-outline' },
      { key: 'mortgage', label: t('recurring.templateMortgage'), icon: 'business-outline' },
      { key: 'childcare', label: t('recurring.templateChildcare'), icon: 'happy-outline' },
      { key: 'school', label: t('recurring.templateSchool'), icon: 'school-outline' },
      { key: 'loan', label: t('recurring.templateLoan'), icon: 'cash-outline' },
      { key: 'transport', label: t('recurring.templateTransport'), icon: 'bus-outline' },
    ],
    [t]
  );

  useEffect(() => {
    dispatch(fetchCategories()).catch(() => undefined);
    dispatch(fetchRecurringRules()).catch(() => undefined);
  }, [dispatch]);

  const resolveIconName = (icon?: string | null): keyof typeof Ionicons.glyphMap => {
    if (!icon) {
      return 'pricetag';
    }
    return icon in Ionicons.glyphMap ? (icon as keyof typeof Ionicons.glyphMap) : 'pricetag';
  };

  const handleAmountChange = (text: string) => {
    setAmountText(text);
    setAmountValue(parseMoneyInput(text));
  };

  const handleDueDayChange = (text: string) => {
    const numeric = text.replace(/[^0-9]/g, '');
    setDueDayText(numeric);
    const parsed = Number(numeric);
    if (!Number.isNaN(parsed)) {
      setDueDay(parsed);
    }
  };

  const resetForm = () => {
    setTitle('');
    setAmountText('');
    setAmountValue(0);
    setDueDay(5);
    setDueDayText('5');
    setRemindDays(3);
    setSelectedCategoryId(null);
    setEditingRuleId(null);
  };

  const validate = () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('recurring.nameRequired'));
      return false;
    }
    if (amountValue <= 0) {
      Alert.alert(t('common.error'), t('recurring.amountRequired'));
      return false;
    }
    if (!selectedCategoryId) {
      Alert.alert(t('common.error'), t('recurring.categoryRequired'));
      return false;
    }
    if (dueDay < 1 || dueDay > 28) {
      Alert.alert(t('common.error'), t('recurring.dueDayRequired'));
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) {
      return;
    }

    setIsSaving(true);
    try {
      if (isEditing && editingRuleId) {
        await dispatch(
          updateRecurringRule({
            id: editingRuleId,
            updates: {
              title: title.trim(),
              amount: amountValue,
              category_id: selectedCategoryId,
              due_day: dueDay,
              remind_days_before: remindDays,
            },
          })
        ).unwrap();
        Alert.alert(t('common.save'), t('recurring.updated'));
      } else {
        await dispatch(
          createRecurringRule({
            title: title.trim(),
            amount: amountValue,
            currency: 'TRY',
            category_id: selectedCategoryId,
            due_day: dueDay,
            remind_days_before: remindDays,
            is_active: 1,
          })
        ).unwrap();
        Alert.alert(t('common.save'), t('recurring.saved'));
      }
      resetForm();
    } catch (error) {
      Alert.alert(t('common.error'), isEditing ? t('recurring.updateFailed') : t('recurring.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (rule: RecurringRule) => {
    setEditingRuleId(rule.id);
    setTitle(rule.title);
    setAmountText(String(rule.amount));
    setAmountValue(rule.amount);
    setDueDay(rule.due_day);
    setDueDayText(String(rule.due_day));
    setRemindDays(rule.remind_days_before);
    setSelectedCategoryId(rule.category_id);
  };

  const handleDelete = (rule: RecurringRule) => {
    Alert.alert(t('recurring.deleteTitle'), t('recurring.deletePrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await dispatch(deleteRecurringRule(rule.id)).unwrap();
          } catch (error) {
            Alert.alert(t('common.error'), t('recurring.deleteFailed'));
          }
        },
      },
    ]);
  };

  const handleToggle = async (rule: RecurringRule) => {
    try {
      await dispatch(
        toggleRecurringRule({
          id: rule.id,
          isActive: rule.is_active === 1 ? 0 : 1,
        })
      ).unwrap();
    } catch (error) {
      Alert.alert(t('common.error'), t('recurring.updateFailed'));
    }
  };

  const formattedPreview = useMemo(() => formatMoney(amountValue || 0, 'TRY'), [amountValue]);

  return (
    <>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: insets.top + 12 },
        ]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{t('recurring.title')}</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>{t('recurring.heroSubtitle')}</Text>
        </View>

        <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.heroAccent, { backgroundColor: colors.primary }]} />
          <View style={styles.heroRow}>
            <View style={[styles.heroIcon, { backgroundColor: colors.primary }]}>
              <Ionicons name="repeat-outline" size={20} color="#FFFFFF" />
            </View>
            <View style={styles.heroText}>
              <Text style={[styles.heroTitle, { color: colors.text }]}>{t('recurring.heroTitle')}</Text>
              <Text style={[styles.heroSubtitle, { color: colors.muted }]}>
                {t('recurring.heroSubtitle')}
              </Text>
            </View>
          </View>
          <Pressable
            style={[styles.heroButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowTemplates(true)}>
            <Text style={styles.heroButtonText}>{t('recurring.templateButton')}</Text>
            <Ionicons name="sparkles-outline" size={16} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.formHeader}>
            <View style={[styles.formIcon, { backgroundColor: colors.primary }]}>
              <Ionicons name="list-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.formText}>
              <Text style={[styles.formTitle, { color: colors.text }]}>{t('recurring.formTitle')}</Text>
              <Text style={[styles.formSubtitle, { color: colors.muted }]}>
                {t('recurring.formSubtitle')}
              </Text>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.muted }]}>{t('recurring.nameLabel')}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t('recurring.namePlaceholder')}
              placeholderTextColor={colors.muted}
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.rowItem}>
              <Text style={[styles.label, { color: colors.muted }]}>{t('recurring.amountLabel')}</Text>
              <TextInput
                value={amountText}
                onChangeText={handleAmountChange}
                placeholder={t('recurring.amountPlaceholder')}
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                style={[styles.input, { borderColor: colors.border, color: colors.text }]}
              />
              <Text style={[styles.helper, { color: colors.muted }]}>{formattedPreview}</Text>
            </View>
            <View style={styles.rowItem}>
              <Text style={[styles.label, { color: colors.muted }]}>{t('recurring.categoryLabel')}</Text>
              <Pressable
                style={[styles.selector, { borderColor: colors.border }]}
                onPress={() => setShowCategoryPicker(true)}>
                <Text style={[styles.selectorText, { color: colors.text }]}>
                  {selectedCategoryId
                    ? translateCategoryName(categoryMap.get(selectedCategoryId)?.name ?? '', locale)
                    : t('recurring.categoryPlaceholder')}
                </Text>
                <Ionicons name="chevron-down" size={18} color={colors.muted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.rowItem}>
              <Text style={[styles.label, { color: colors.muted }]}>{t('recurring.dueDayLabel')}</Text>
              <TextInput
                value={dueDayText}
                onChangeText={handleDueDayChange}
                placeholder="5"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                style={[styles.input, { borderColor: colors.border, color: colors.text }]}
              />
              <Text style={[styles.helper, { color: colors.muted }]}>{t('recurring.dueDayHelper')}</Text>
            </View>
            <View style={styles.rowItem}>
              <Text style={[styles.label, { color: colors.muted }]}>{t('recurring.remindLabel')}</Text>
              <View style={styles.chipRow}>
                {[0, 1, 3, 5, 7].map((day) => (
                  <Pressable
                    key={day}
                    style={[
                      styles.chip,
                      { borderColor: colors.border },
                      remindDays === day && { borderColor: colors.primary },
                    ]}
                    onPress={() => setRemindDays(day)}>
                    <Text style={[styles.chipText, { color: colors.text }]}>
                      {day}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[styles.helper, { color: colors.muted }]}>{t('recurring.remindHelper')}</Text>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              style={[
                styles.primaryButton,
                { backgroundColor: colors.primary },
                (isSaving || loading) && styles.buttonDisabled,
              ]}
              onPress={handleSave}
              disabled={isSaving || loading}>
              <Text style={styles.primaryButtonText}>
                {isEditing ? t('recurring.updateAction') : t('recurring.saveAction')}
              </Text>
            </Pressable>
            {isEditing && (
              <Pressable style={[styles.ghostButton, { borderColor: colors.border }]} onPress={resetForm}>
                <Text style={[styles.ghostButtonText, { color: colors.text }]}>
                  {t('recurring.cancelEdit')}
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('recurring.listTitle')}</Text>
          {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
          {!loading && rules.length === 0 && (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('recurring.emptyTitle')}</Text>
              <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{t('recurring.emptySubtitle')}</Text>
            </View>
          )}
          <View style={styles.ruleList}>
            {rules.map((rule) => {
              const category = categoryMap.get(rule.category_id);
              return (
                <View
                  key={rule.id}
                  style={[styles.ruleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
                    <View style={styles.ruleDetailItem}>
                      <Text style={[styles.ruleDetailLabel, { color: colors.muted }]}>
                        {t('recurring.dueDayLabel')}
                      </Text>
                      <Text style={[styles.ruleDetailValue, { color: colors.text }]}>
                        {rule.due_day}
                      </Text>
                    </View>
                    <View style={styles.ruleDetailItem}>
                      <Text style={[styles.ruleDetailLabel, { color: colors.muted }]}>
                        {t('recurring.remindLabel')}
                      </Text>
                      <Text style={[styles.ruleDetailValue, { color: colors.text }]}>
                        {rule.remind_days_before}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.ruleActions}>
                    <Pressable
                      style={[styles.actionButton, { borderColor: colors.border }]}
                      onPress={() => handleEdit(rule)}>
                      <Ionicons name="create-outline" size={18} color={colors.text} />
                      <Text style={[styles.actionText, { color: colors.text }]}>
                        {t('recurring.editAction')}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[styles.actionButton, { borderColor: colors.border }]}
                      onPress={() => handleToggle(rule)}>
                      <Ionicons
                        name={rule.is_active === 1 ? 'pause-circle-outline' : 'play-circle-outline'}
                        size={18}
                        color={colors.primary}
                      />
                      <Text style={[styles.actionText, { color: colors.text }]}>
                        {t('recurring.toggleActive')}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[styles.actionButton, { borderColor: colors.border }]}
                      onPress={() => handleDelete(rule)}>
                      <Ionicons name="trash-outline" size={18} color={colors.expense} />
                      <Text style={[styles.actionText, { color: colors.expense }]}>
                        {t('common.delete')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <Modal visible={showTemplates} transparent animationType="slide">
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowTemplates(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {t('recurring.templatesTitle')}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.muted }]}>
                  {t('recurring.templatesSubtitle')}
                </Text>
              </View>
              <Pressable onPress={() => setShowTemplates(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.templateGrid}>
              {templates.map((item) => (
                <Pressable
                  key={item.key}
                  style={[styles.templateCard, { borderColor: colors.border }]}
                  onPress={() => {
                    setTitle(item.label);
                    setShowTemplates(false);
                  }}>
                  <View style={[styles.templateIcon, { backgroundColor: colors.background }]}>
                    <Ionicons name={item.icon} size={18} color={colors.primary} />
                  </View>
                  <Text style={[styles.templateText, { color: colors.text }]}>{item.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showCategoryPicker} transparent animationType="slide">
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowCategoryPicker(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {t('recurring.categoryLabel')}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.muted }]}>
                  {t('recurring.categoryPlaceholder')}
                </Text>
              </View>
              <Pressable onPress={() => setShowCategoryPicker(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.templateGrid}>
              {expenseCategories.map((item) => (
                <Pressable
                  key={item.id}
                  style={[styles.templateCard, { borderColor: colors.border }]}
                  onPress={() => {
                    setSelectedCategoryId(item.id);
                    setShowCategoryPicker(false);
                  }}>
                  <View style={[styles.templateIcon, { backgroundColor: item.color ?? colors.primary }]}>
                    <Ionicons name={resolveIconName(item.icon)} size={18} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.templateText, { color: colors.text }]}>
                    {translateCategoryName(item.name, locale)}
                  </Text>
                </Pressable>
              ))}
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
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 16,
    overflow: 'hidden',
  },
  heroAccent: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    right: -60,
    top: -60,
    opacity: 0.18,
  },
  heroRow: {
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
    gap: 6,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  heroSubtitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  heroButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  formCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  formIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formText: {
    flex: 1,
    gap: 4,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  formSubtitle: {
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowItem: {
    flex: 1,
    gap: 8,
  },
  selector: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorText: {
    fontSize: 14,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  primaryButton: {
    flex: 1,
    minWidth: 160,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  ghostButton: {
    flex: 1,
    minWidth: 140,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  ghostButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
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
  ruleList: {
    gap: 14,
  },
  ruleCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ruleIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleText: {
    flex: 1,
    gap: 4,
  },
  ruleTitle: {
    fontSize: 16,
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
    fontSize: 14,
    fontWeight: '700',
  },
  ruleStatusText: {
    fontSize: 12,
  },
  ruleDetailRow: {
    flexDirection: 'row',
    gap: 12,
  },
  ruleDetailItem: {
    flex: 1,
    gap: 4,
  },
  ruleDetailLabel: {
    fontSize: 12,
  },
  ruleDetailValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  ruleActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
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
    maxHeight: '85%',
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
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: 12,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingBottom: 24,
  },
  templateCard: {
    width: '47%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  templateIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
