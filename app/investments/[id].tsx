import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  deleteAsset,
  fetchAssetById,
  fetchAssetTransactions,
  updateAsset,
} from '@/store/slices/assetsSlice';
import { getThemeColors } from '@/utils/theme';

export default function InvestmentDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const asset = useAppSelector((state) => state.assets.current);
  const transactions = useAppSelector((state) => state.assets.transactions);
  const loading = useAppSelector((state) => state.assets.loading);

  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [currency, setCurrency] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (typeof id === 'string') {
      dispatch(fetchAssetById(id)).catch(() => undefined);
      dispatch(fetchAssetTransactions(id)).catch(() => undefined);
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (asset) {
      setName(asset.name);
      setUnit(asset.unit);
      setCurrency(asset.currency);
    }
  }, [asset]);

  const totalQuantity = useMemo(
    () => transactions.reduce((sum, item) => sum + (item.type === 'buy' ? item.quantity : -item.quantity), 0),
    [transactions]
  );

  const handleSave = async () => {
    if (!asset) {
      return;
    }
    if (!name.trim()) {
      Alert.alert(t('common.error'), t('investments.nameRequired'));
      return;
    }

    setIsSaving(true);
    try {
      await dispatch(
        updateAsset({
          id: asset.id,
          updates: {
            name: name.trim(),
            unit: unit.trim() ? unit.trim() : 'unit',
            currency: currency.trim() ? currency.trim().toUpperCase() : 'TRY',
          },
        })
      ).unwrap();
      router.replace('/investments');
    } catch (error) {
      Alert.alert(t('common.error'), t('investments.updateFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (!asset) {
      return;
    }
    Alert.alert(t('investments.deleteTitle'), t('investments.deletePrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await dispatch(deleteAsset(asset.id)).unwrap();
            router.replace('/investments');
          } catch (error) {
            Alert.alert(t('common.error'), t('investments.deleteFailed'));
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + 12 },
      ]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('investments.detail')}</Text>
        <View style={styles.topSpacer} />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.muted }]}>{t('investments.nameLabel')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('investments.namePlaceholder')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
          />
        </View>
        <View style={styles.row}>
          <View style={styles.rowItem}>
            <Text style={[styles.label, { color: colors.muted }]}>{t('investments.unitLabel')}</Text>
            <TextInput
              value={unit}
              onChangeText={setUnit}
              placeholder={t('investments.unitPlaceholder')}
              placeholderTextColor={colors.muted}
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />
          </View>
          <View style={styles.rowItem}>
            <Text style={[styles.label, { color: colors.muted }]}>{t('investments.currencyLabel')}</Text>
            <TextInput
              value={currency}
              onChangeText={setCurrency}
              placeholder={t('investments.currencyPlaceholder')}
              placeholderTextColor={colors.muted}
              autoCapitalize="characters"
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('investments.transactionsTitle')}</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>{t('investments.transactionsSubtitle')}</Text>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryLabel, { color: colors.muted }]}>
            {t('investments.quantityLabel')}
          </Text>
          <Text style={[styles.summaryValue, { color: colors.text }]}>
            {totalQuantity.toLocaleString()} {unit || t('investments.unitUnit')}
          </Text>
        </View>
      </View>

      <View style={styles.list}>
        {transactions.map((item) => (
          <View key={item.id} style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.listRow}>
              <View>
                <Text style={[styles.listTitle, { color: colors.text }]}>
                  {item.quantity} {unit || t('investments.unitUnit')}
                </Text>
                <Text style={[styles.listSubtitle, { color: colors.muted }]}>
                  {new Date(item.date).toLocaleDateString()}
                </Text>
              </View>
              <Text style={[styles.listMeta, { color: colors.muted }]}>{item.type.toUpperCase()}</Text>
            </View>
            {item.note && (
              <Text style={[styles.listNote, { color: colors.muted }]}>{item.note}</Text>
            )}
          </View>
        ))}
      </View>

      <Pressable
        style={[styles.primaryButton, { backgroundColor: colors.primary }]}
        onPress={handleSave}
        disabled={isSaving || loading}>
        <Text style={styles.primaryButtonText}>{t('investments.updateAction')}</Text>
      </Pressable>

      <Pressable style={[styles.deleteButton, { borderColor: colors.border }]} onPress={handleDelete}>
        <Ionicons name="trash-outline" size={18} color={colors.expense} />
        <Text style={[styles.deleteButtonText, { color: colors.expense }]}>{t('common.delete')}</Text>
      </Pressable>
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
  topSpacer: {
    width: 36,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowItem: {
    flex: 1,
    gap: 8,
  },
  primaryButton: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  deleteButton: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  list: {
    gap: 12,
  },
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  listSubtitle: {
    fontSize: 12,
  },
  listMeta: {
    fontSize: 11,
    fontWeight: '700',
  },
  listNote: {
    fontSize: 12,
  },
});
