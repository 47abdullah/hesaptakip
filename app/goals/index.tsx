import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { adjustGoalAmount, fetchActiveGoals } from '@/store/slices/goalsSlice';
import { Goal } from '@/types/models';
import { formatMoney, parseMoneyInput } from '@/utils/money';
import { getThemeColors } from '@/utils/theme';

export default function GoalsIndex() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const locale = useAppSelector((state) => state.settings.locale);
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const goals = useAppSelector((state) => state.goals.items);
  const loading = useAppSelector((state) => state.goals.loading);
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null);
  const [showAdjust, setShowAdjust] = useState(false);
  const [adjustMode, setAdjustMode] = useState<'add' | 'remove'>('add');
  const [adjustText, setAdjustText] = useState('');
  const [adjustValue, setAdjustValue] = useState(0);

  useEffect(() => {
    dispatch(fetchActiveGoals()).catch(() => undefined);
  }, [dispatch]);

  const resetAdjust = () => {
    setShowAdjust(false);
    setActiveGoal(null);
    setAdjustMode('add');
    setAdjustText('');
    setAdjustValue(0);
  };

  const openAdjust = (goal: Goal, mode: 'add' | 'remove') => {
    setActiveGoal(goal);
    setAdjustMode(mode);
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
    if (adjustMode === 'remove' && adjustValue > activeGoal.current_amount) {
      Alert.alert(t('common.error'), t('goals.adjustTooHigh'));
      return;
    }

    try {
      const delta = adjustMode === 'add' ? adjustValue : -adjustValue;
      await dispatch(adjustGoalAmount({ id: activeGoal.id, delta })).unwrap();
      resetAdjust();
      Alert.alert(t('common.save'), t('goals.updated'));
    } catch (error) {
      Alert.alert(t('common.error'), t('goals.updateFailed'));
    }
  };

  const formattedAdjust = useMemo(() => formatMoney(adjustValue || 0, 'TRY'), [adjustValue]);

  const actionItems = [
    {
      key: 'new',
      icon: 'add-circle-outline' as const,
      color: colors.primary,
      title: t('goals.newAction'),
      subtitle: t('goals.newPlaceholder'),
      onPress: () => router.push('/goals/new'),
    },
    {
      key: 'track',
      icon: 'wallet-outline' as const,
      color: colors.positive,
      title: t('goals.trackAction'),
      subtitle: t('goals.listPlaceholder'),
    },
    {
      key: 'insight',
      icon: 'trending-up-outline' as const,
      color: colors.primary,
      title: t('goals.insightAction'),
      subtitle: t('goals.detailPlaceholder'),
    },
  ];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('goals.title')}</Text>
        <Text style={[styles.tagline, { color: colors.muted }]}>{t('goals.heroTitle')}</Text>
      </View>

      <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.heroAccent, { backgroundColor: colors.primary }]} />
        <View style={styles.heroRow}>
          <View style={[styles.heroIcon, { backgroundColor: colors.primary }]}>
            <Ionicons name="flag-outline" size={20} color="#FFFFFF" />
          </View>
          <View style={styles.heroText}>
            <Text style={[styles.heroTitle, { color: colors.text }]}>{t('goals.newAction')}</Text>
            <Text style={[styles.heroSubtitle, { color: colors.muted }]}>
              {t('goals.heroSubtitle')}
            </Text>
          </View>
        </View>
        <Pressable
          style={[styles.heroButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/goals/new')}>
          <Text style={styles.heroButtonText}>{t('goals.newAction')}</Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('goals.actionsTitle')}</Text>
        <View style={styles.actionList}>
          {actionItems.map((item) => {
            const content = (
              <>
                <View style={[styles.actionIcon, { backgroundColor: item.color }]}>
                  <Ionicons name={item.icon} size={18} color="#FFFFFF" />
                </View>
                <View style={styles.actionText}>
                  <Text style={[styles.actionTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.actionSubtitle, { color: colors.muted }]}>{item.subtitle}</Text>
                </View>
                {item.onPress && (
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                )}
              </>
            );

            if (item.onPress) {
              return (
                <Pressable
                  key={item.key}
                  style={[styles.actionCard, { borderColor: colors.border, backgroundColor: colors.card }]}
                  onPress={item.onPress}>
                  {content}
                </Pressable>
              );
            }

            return (
              <View
                key={item.key}
                style={[styles.actionCard, { borderColor: colors.border, backgroundColor: colors.card }]}>
                {content}
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('goals.listTitle')}</Text>
        {loading && <Text style={[styles.muted, { color: colors.muted }]}>{t('common.loading')}</Text>}
        {!loading && goals.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.background }]}>
              <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('goals.emptyTitle')}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{t('goals.emptySubtitle')}</Text>
            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/goals/new')}>
              <Text style={styles.primaryButtonText}>{t('goals.newAction')}</Text>
            </Pressable>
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

                <View style={styles.goalActions}>
                  <Pressable
                    style={[styles.goalActionButton, { borderColor: colors.border }]}
                    onPress={() => openAdjust(goal, 'add')}>
                    <Ionicons name="add-circle-outline" size={18} color={colors.positive} />
                    <Text style={[styles.goalActionText, { color: colors.positive }]}>
                      {t('goals.addFunds')}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.goalActionButton, { borderColor: colors.border }]}
                    onPress={() => openAdjust(goal, 'remove')}>
                    <Ionicons name="remove-circle-outline" size={18} color={colors.expense} />
                    <Text style={[styles.goalActionText, { color: colors.expense }]}>
                      {t('goals.removeFunds')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <Modal visible={showAdjust} transparent animationType="slide" onRequestClose={resetAdjust}>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={resetAdjust} />
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleGroup}>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {t('goals.adjustTitle')}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.muted }]}>
                  {t('goals.adjustSubtitle')}
                </Text>
              </View>
              <Pressable onPress={resetAdjust}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            {activeGoal && (
              <View style={styles.sheetMeta}>
                <Text style={[styles.sheetGoalTitle, { color: colors.text }]}>{activeGoal.title}</Text>
                <Text style={[styles.sheetGoalAmount, { color: colors.muted }]}>
                  {formatMoney(activeGoal.current_amount, activeGoal.currency)} /{' '}
                  {formatMoney(activeGoal.target_amount, activeGoal.currency)}
                </Text>
              </View>
            )}

            <View style={styles.adjustToggle}>
              <Pressable
                style={[
                  styles.toggleButton,
                  adjustMode === 'add' && { borderColor: colors.positive },
                ]}
                onPress={() => setAdjustMode('add')}>
                <Ionicons name="add-circle-outline" size={18} color={colors.positive} />
                <Text style={[styles.toggleText, { color: colors.text }]}>{t('goals.addFunds')}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.toggleButton,
                  adjustMode === 'remove' && { borderColor: colors.expense },
                ]}
                onPress={() => setAdjustMode('remove')}>
                <Ionicons name="remove-circle-outline" size={18} color={colors.expense} />
                <Text style={[styles.toggleText, { color: colors.text }]}>{t('goals.removeFunds')}</Text>
              </Pressable>
            </View>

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
              <Text style={styles.primaryButtonText}>
                {adjustMode === 'add' ? t('goals.addFunds') : t('goals.removeFunds')}
              </Text>
            </Pressable>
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
  },
  header: {
    gap: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  tagline: {
    fontSize: 15,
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
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  actionList: {
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
    gap: 4,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  actionSubtitle: {
    fontSize: 12,
  },
  emptyCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 10,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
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
    fontSize: 13,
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
  goalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  goalActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
  },
  goalActionText: {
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
  adjustToggle: {
    flexDirection: 'row',
    gap: 10,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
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
});
