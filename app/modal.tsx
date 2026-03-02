import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/i18n';
import { useAppSelector } from '@/store/hooks';
import { getThemeColors } from '@/utils/theme';

export default function ModalScreen() {
  const router = useRouter();
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);

  const actions = [
    {
      key: 'income',
      title: t('add.actionIncome'),
      subtitle: t('add.actionIncomeSubtitle'),
      icon: 'arrow-down-circle',
      color: '#22C55E',
      onPress: () => router.replace('/(tabs)/add?type=income'),
    },
    {
      key: 'expense',
      title: t('add.actionExpense'),
      subtitle: t('add.actionExpenseSubtitle'),
      icon: 'arrow-up-circle',
      color: '#F97316',
      onPress: () => router.replace('/(tabs)/add?type=expense'),
    },
    {
      key: 'goal',
      title: t('add.actionGoal'),
      subtitle: t('add.actionGoalSubtitle'),
      icon: 'flag',
      color: '#38BDF8',
      onPress: () => router.replace('/goals/new'),
    },
    {
      key: 'recurring',
      title: t('add.actionRecurring'),
      subtitle: t('add.actionRecurringSubtitle'),
      icon: 'repeat',
      color: '#A855F7',
      onPress: () => router.replace('/recurring/new'),
    },
    {
      key: 'investment',
      title: t('add.actionInvestment'),
      subtitle: t('add.actionInvestmentSubtitle'),
      icon: 'trending-up',
      color: '#FACC15',
      onPress: () => router.replace('/investments/new'),
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <View style={styles.header}>
        <Pressable
          style={[styles.closeButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.back()}>
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('add.actionTitle')}</Text>
        <View style={styles.closeButtonSpacer} />
      </View>

      <Text style={[styles.subtitle, { color: colors.muted }]}>{t('add.subtitle')}</Text>

      <View style={styles.panel}>
        {actions.map((action) => (
          <Pressable
            key={action.key}
            style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={action.onPress}>
            <View style={[styles.actionIcon, { backgroundColor: `${action.color}22` }]}>
              <Ionicons name={action.icon as any} size={22} color={action.color}/>
            </View>
            <Text style={[styles.actionTitle, { color: colors.text }]}>{action.title}</Text>
            <Text style={[styles.actionSubtitle, { color: colors.muted }]}>{action.subtitle}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 56,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  closeButtonSpacer: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
  },
  panel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  actionCard: {
    width: '47%',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  actionSubtitle: {
    fontSize: 12,
  },
});
