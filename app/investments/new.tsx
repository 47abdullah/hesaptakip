import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { createAssetWithTransaction } from '@/store/slices/assetsSlice';
import { getThemeColors } from '@/utils/theme';
import { parseMoneyInput } from '@/utils/money';

export default function InvestmentsNew() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.settings.theme);
  const colors = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const loading = useAppSelector((state) => state.assets.loading);

  const [name, setName] = useState('');
  const [unit, setUnit] = useState(t('investments.unitGram'));
  const [currency, setCurrency] = useState('TRY');
  const [categoryKey, setCategoryKey] = useState('gold');
  const [quantityText, setQuantityText] = useState('');
  const [quantityValue, setQuantityValue] = useState(0);
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const locale = useAppSelector((state) => state.settings.locale);
  const localeTag = locale === 'tr' ? 'tr-TR' : 'en-US';

  const categories = useMemo(
    () => [
      {
        key: 'gold',
        label: t('investments.categoryGold'),
        unit: t('investments.unitGram'),
        currency: 'TRY',
        sample: t('investments.sampleGold'),
        icon: 'sparkles-outline' as const,
      },
      {
        key: 'fx',
        label: t('investments.categoryFx'),
        unit: t('investments.unitUnit'),
        currency: 'USD',
        sample: t('investments.sampleFx'),
        icon: 'cash-outline' as const,
      },
      {
        key: 'crypto',
        label: t('investments.categoryCrypto'),
        unit: t('investments.unitCoin'),
        currency: 'USD',
        sample: t('investments.sampleCrypto'),
        icon: 'logo-bitcoin' as const,
      },
      {
        key: 'stock',
        label: t('investments.categoryStock'),
        unit: t('investments.unitShare'),
        currency: 'TRY',
        sample: t('investments.sampleStock'),
        icon: 'trending-up-outline' as const,
      },
      {
        key: 'fund',
        label: t('investments.categoryFund'),
        unit: t('investments.unitUnit'),
        currency: 'TRY',
        sample: t('investments.sampleFund'),
        icon: 'pie-chart-outline' as const,
      },
    ],
    [t]
  );

  const activeCategory = categories.find((item) => item.key === categoryKey) ?? categories[0];

  const handleCategorySelect = (key: string) => {
    const selected = categories.find((item) => item.key === key);
    if (!selected) {
      return;
    }
    setCategoryKey(key);
    setUnit(selected.unit);
    setCurrency(selected.currency);
    setName((prev) => (prev.trim() ? prev : selected.sample));
  };

  const handleQuantityChange = (text: string) => {
    setQuantityText(text);
    setQuantityValue(parseMoneyInput(text, localeTag));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(t('common.error'), t('investments.nameRequired'));
      return;
    }
    if (quantityValue <= 0) {
      Alert.alert(t('common.error'), t('investments.quantityRequired'));
      return;
    }

    setIsSaving(true);
    try {
      const normalizedName = name.trim();
      const symbol = normalizedName.replace(/\s+/g, '').toUpperCase() || 'ASSET';
      await dispatch(
        createAssetWithTransaction({
          asset: {
            name: normalizedName,
            symbol,
            unit: unit.trim() ? unit.trim() : activeCategory.unit,
            currency: currency.trim() ? currency.trim().toUpperCase() : activeCategory.currency,
          },
          transaction: {
            type: 'buy',
            quantity: quantityValue,
            price_per_unit: 0,
            total_value: 0,
            fee: 0,
            date: Date.now(),
            note: note.trim() ? note.trim() : null,
          },
        })
      ).unwrap();
      router.replace('/investments');
    } catch (error) {
      Alert.alert(t('common.error'), t('investments.saveFailed'));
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
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('investments.addAction')}</Text>
        <View style={styles.topSpacer} />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.muted }]}>{t('investments.categoryLabel')}</Text>
          <View style={styles.chipRow}>
            {categories.map((item) => {
              const active = item.key === categoryKey;
              return (
                <Pressable
                  key={item.key}
                  style={[
                    styles.chip,
                    { borderColor: colors.border },
                    active && { borderColor: colors.primary, backgroundColor: colors.background },
                  ]}
                  onPress={() => handleCategorySelect(item.key)}>
                  <Ionicons name={item.icon} size={16} color={active ? colors.primary : colors.muted} />
                  <Text style={[styles.chipText, { color: active ? colors.primary : colors.text }]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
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
        <View style={styles.row}>
          <View style={styles.rowItem}>
            <Text style={[styles.label, { color: colors.muted }]}>{t('investments.quantityLabel')}</Text>
            <TextInput
              value={quantityText}
              onChangeText={handleQuantityChange}
              placeholder={t('investments.quantityPlaceholder')}
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />
          </View>
        </View>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.muted }]}>{t('investments.noteLabel')}</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('investments.notePlaceholder')}
            placeholderTextColor={colors.muted}
            style={[styles.input, styles.noteInput, { borderColor: colors.border, color: colors.text }]}
            multiline
          />
        </View>
      </View>

      <Pressable
        style={[styles.primaryButton, { backgroundColor: colors.primary }]}
        onPress={handleSave}
        disabled={isSaving || loading}>
        <Text style={styles.primaryButtonText}>{t('investments.saveAction')}</Text>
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
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  topSpacer: {
    width: 36,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowItem: {
    flex: 1,
    gap: 8,
  },
  noteInput: {
    minHeight: 56,
    textAlignVertical: 'top',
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
});
