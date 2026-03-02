import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { completeGoal, createGoal, deleteGoal, fetchActiveGoals, updateGoal } from '@/store/slices/goalsSlice';
import { Goal } from '@/types/models';
import { formatMoney, parseMoneyInput } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function GoalsNew() {
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const goals = useAppSelector((state) => state.goals.items);
  const loading = useAppSelector((state) => state.goals.loading);

  const [title, setTitle] = useState('');
  const [targetText, setTargetText] = useState('');
  const [targetValue, setTargetValue] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [currentValue, setCurrentValue] = useState(0);
  const [targetDate, setTargetDate] = useState<number | null>(null);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const isEditing = !!editingGoalId;

  useEffect(() => {
    dispatch(fetchActiveGoals()).catch(() => undefined);
  }, [dispatch]);

  const resetForm = () => {
    setTitle('');
    setTargetText('');
    setTargetValue(0);
    setCurrentText('');
    setCurrentValue(0);
    setTargetDate(null);
    setEditingGoalId(null);
  };

  const handleTargetChange = (text: string) => {
    setTargetText(text);
    setTargetValue(parseMoneyInput(text));
  };

  const handleCurrentChange = (text: string) => {
    setCurrentText(text);
    setCurrentValue(parseMoneyInput(text));
  };

  const openDateSelector = () => {
    const now = Date.now();
    Alert.alert(t('common.selectDate'), '', [
      { text: t('common.today'), onPress: () => setTargetDate(now) },
      { text: t('home.daysLater', { days: 30 }), onPress: () => setTargetDate(now + 30 * 86400000) },
      { text: t('home.daysLater', { days: 90 }), onPress: () => setTargetDate(now + 90 * 86400000) },
      { text: t('common.clear'), onPress: () => setTargetDate(null) },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('goals.nameRequired'));
      return;
    }
    if (targetValue <= 0) {
      Alert.alert(t('common.error'), t('goals.targetRequired'));
      return;
    }

    setIsSaving(true);
    try {
      if (isEditing && editingGoalId) {
        await dispatch(
          updateGoal({
            id: editingGoalId,
            updates: {
              title: title.trim(),
              target_amount: targetValue,
              current_amount: currentValue,
              target_date: targetDate,
            },
          })
        ).unwrap();
        Alert.alert(t('common.save'), t('goals.updated'));
      } else {
        await dispatch(
          createGoal({
            title: title.trim(),
            target_amount: targetValue,
            current_amount: currentValue,
            target_date: targetDate,
            currency: 'TRY',
            status: 'active',
          })
        ).unwrap();
        Alert.alert(t('common.save'), t('goals.saved'));
      }
      resetForm();
    } catch (error) {
      Alert.alert(
        t('common.error'),
        isEditing ? t('goals.updateFailed') : t('goals.saveFailed')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setTitle(goal.title);
    setTargetText(String(goal.target_amount));
    setTargetValue(goal.target_amount);
    setCurrentText(String(goal.current_amount));
    setCurrentValue(goal.current_amount);
    setTargetDate(goal.target_date);
  };

  const handleDelete = (goal: Goal) => {
    Alert.alert(t('goals.deleteTitle'), t('goals.deletePrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await dispatch(deleteGoal(goal.id)).unwrap();
          } catch (error) {
            Alert.alert(t('common.error'), t('goals.deleteFailed'));
          }
        },
      },
    ]);
  };

  const handleComplete = (goal: Goal) => {
    Alert.alert(t('goals.completeAction'), t('goals.completePrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('goals.completeAction'),
        onPress: async () => {
          try {
            await dispatch(completeGoal(goal.id)).unwrap();
            Alert.alert(t('common.save'), t('goals.completed'));
          } catch (error) {
            Alert.alert(t('common.error'), t('goals.completeFailed'));
          }
        },
      },
    ]);
  };

  const formattedTarget = useMemo(() => formatMoney(targetValue || 0, 'TRY'), [targetValue]);
  const formattedCurrent = useMemo(() => formatMoney(currentValue || 0, 'TRY'), [currentValue]);
  const suggestions = useMemo(
    () => [
      { key: 'car', label: t('goals.suggestionCar'), icon: 'car-sport-outline' as const },
      { key: 'home', label: t('goals.suggestionHome'), icon: 'home-outline' as const },
      { key: 'vacation', label: t('goals.suggestionVacation'), icon: 'airplane-outline' as const },
      { key: 'education', label: t('goals.suggestionEducation'), icon: 'school-outline' as const },
      { key: 'wedding', label: t('goals.suggestionWedding'), icon: 'heart-outline' as const },
      { key: 'health', label: t('goals.suggestionHealth'), icon: 'medkit-outline' as const },
      { key: 'emergency', label: t('goals.suggestionEmergency'), icon: 'alert-circle-outline' as const },
      { key: 'electronics', label: t('goals.suggestionElectronics'), icon: 'laptop-outline' as const },
      { key: 'baby', label: t('goals.suggestionBaby'), icon: 'happy-outline' as const },
      { key: 'business', label: t('goals.suggestionBusiness'), icon: 'briefcase-outline' as const },
      { key: 'travel', label: t('goals.suggestionTravel'), icon: 'compass-outline' as const },
      { key: 'renovation', label: t('goals.suggestionRenovation'), icon: 'hammer-outline' as const },
      { key: 'investment', label: t('goals.suggestionInvestment'), icon: 'trending-up-outline' as const },
      { key: 'gift', label: t('goals.suggestionGift'), icon: 'gift-outline' as const },
      { key: 'hobby', label: t('goals.suggestionHobby'), icon: 'color-palette-outline' as const },
    ],
    [t]
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('goals.new')}</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>{t('goals.formSubtitle')}</Text>
      </View>

      <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.formHeader}>
          <View style={[styles.formIcon, { backgroundColor: colors.primary }]}>
            <Ionicons name="flag-outline" size={18} color="#FFFFFF" />
          </View>
          <View style={styles.formText}>
            <Text style={[styles.formTitle, { color: colors.text }]}>{t('goals.formTitle')}</Text>
            <Text style={[styles.formSubtitle, { color: colors.muted }]}>{t('goals.formSubtitle')}</Text>
          </View>
          <Pressable
            style={[styles.templateButton, { borderColor: colors.border }]}
            onPress={() => setShowSuggestions(true)}>
            <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
            <Text style={[styles.templateButtonText, { color: colors.primary }]}>
              {t('goals.chooseTemplate')}
            </Text>
          </Pressable>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.muted }]}>{t('goals.nameLabel')}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={t('goals.namePlaceholder')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
          />
        </View>

        <View style={styles.row}>
          <View style={styles.rowItem}>
            <Text style={[styles.label, { color: colors.muted }]}>{t('goals.targetLabel')}</Text>
            <TextInput
              value={targetText}
              onChangeText={handleTargetChange}
              placeholder={t('goals.targetPlaceholder')}
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />
            <Text style={[styles.helper, { color: colors.muted }]}>{formattedTarget}</Text>
          </View>
          <View style={styles.rowItem}>
            <Text style={[styles.label, { color: colors.muted }]}>{t('goals.currentLabel')}</Text>
            <TextInput
              value={currentText}
              onChangeText={handleCurrentChange}
              placeholder={t('goals.currentPlaceholder')}
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />
            <Text style={[styles.helper, { color: colors.muted }]}>{formattedCurrent}</Text>
          </View>
        </View>

        <Pressable
          style={[styles.dateButton, { borderColor: colors.border }]}
          onPress={openDateSelector}>
          <Ionicons name="calendar-outline" size={18} color={colors.muted} />
          <View style={styles.dateText}>
            <Text style={[styles.label, { color: colors.muted }]}>{t('goals.targetDateLabel')}</Text>
            <Text style={[styles.dateValue, { color: colors.text }]}>
              {targetDate
                ? new Date(targetDate).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')
                : t('goals.targetDateEmpty')}
            </Text>
          </View>
        </Pressable>

        <View style={styles.buttonRow}>
          <Pressable
            style={[
              styles.primaryButton,
              { backgroundColor: colors.primary },
              (isSaving || loading) && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSaving || loading}>
            <Text style={styles.primaryButtonText}>
              {isEditing ? t('goals.updateAction') : t('goals.saveAction')}
            </Text>
          </Pressable>
          {isEditing && (
            <Pressable style={[styles.ghostButton, { borderColor: colors.border }]} onPress={resetForm}>
              <Text style={[styles.ghostButtonText, { color: colors.text }]}>
                {t('goals.cancelEdit')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('goals.listTitle')}</Text>
        {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
        {!loading && goals.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('goals.emptyTitle')}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{t('goals.emptySubtitle')}</Text>
          </View>
        )}
        <View style={styles.goalList}>
          {goals.map((goal) => {
            const progress =
              goal.target_amount > 0 ? Math.min(goal.current_amount / goal.target_amount, 1) : 0;
            const progressPercent = Math.round(progress * 100);
            return (
              <View
                key={goal.id}
                style={[styles.goalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.goalHeader}>
                  <View style={styles.goalText}>
                    <Text style={[styles.goalTitle, { color: colors.text }]}>{goal.title}</Text>
                    <Text style={[styles.goalMeta, { color: colors.muted }]}>
                      {goal.target_date
                        ? new Date(goal.target_date).toLocaleDateString(
                            locale === 'tr' ? 'tr-TR' : 'en-US'
                          )
                        : t('goals.targetDateEmpty')}
                    </Text>
                  </View>
                  <Text style={[styles.goalAmount, { color: colors.text }]}>
                    {formatMoney(goal.current_amount, goal.currency)} /{' '}
                    {formatMoney(goal.target_amount, goal.currency)}
                  </Text>
                </View>

                <View style={styles.progressRow}>
                  <Text style={[styles.progressLabel, { color: colors.muted }]}>
                    {t('goals.progressLabel')}
                  </Text>
                  <Text style={[styles.progressValue, { color: colors.text }]}>
                    {progressPercent}%
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: colors.background }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { backgroundColor: colors.primary, width: `${progressPercent}%` },
                    ]}
                  />
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    style={[styles.actionButton, { borderColor: colors.border }]}
                    onPress={() => handleEdit(goal)}>
                    <Ionicons name="create-outline" size={18} color={colors.text} />
                    <Text style={[styles.actionText, { color: colors.text }]}>{t('transactions.editAction')}</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionButton, { borderColor: colors.border }]}
                    onPress={() => handleComplete(goal)}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={colors.positive} />
                    <Text style={[styles.actionText, { color: colors.positive }]}>
                      {t('goals.completeAction')}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionButton, { borderColor: colors.border }]}
                    onPress={() => handleDelete(goal)}>
                    <Ionicons name="trash-outline" size={18} color={colors.expense} />
                    <Text style={[styles.actionText, { color: colors.expense }]}>{t('common.delete')}</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <Modal visible={showSuggestions} transparent animationType="slide">
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowSuggestions(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {t('goals.suggestionsTitle')}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.muted }]}>
                  {t('goals.suggestionsSubtitle')}
                </Text>
              </View>
              <Pressable onPress={() => setShowSuggestions(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.suggestionGrid}>
              {suggestions.map((item) => (
                <Pressable
                  key={item.key}
                  style={[styles.suggestionCard, { borderColor: colors.border }]}
                  onPress={() => {
                    setTitle(item.label);
                    setShowSuggestions(false);
                  }}>
                  <View style={[styles.suggestionIcon, { backgroundColor: colors.background }]}>
                    <Ionicons name={item.icon} size={18} color={colors.primary} />
                  </View>
                  <Text style={[styles.suggestionText, { color: colors.text }]}>{item.label}</Text>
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
  templateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  templateButtonText: {
    fontSize: 12,
    fontWeight: '700',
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
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  dateText: {
    flex: 1,
    gap: 4,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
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
  goalList: {
    gap: 14,
  },
  goalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  goalHeader: {
    gap: 8,
  },
  goalText: {
    gap: 4,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  goalMeta: {
    fontSize: 12,
  },
  goalAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 12,
  },
  progressValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  actionRow: {
    gap: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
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
  suggestionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingBottom: 24,
  },
  suggestionCard: {
    width: '47%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  suggestionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
