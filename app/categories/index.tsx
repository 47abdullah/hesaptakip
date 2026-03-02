import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories } from '@/store/slices/categoriesSlice';
import { CategoryKind } from '@/types/models';

export default function CategoriesIndex() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const categories = useAppSelector((state) => state.categories.items);
  const loading = useAppSelector((state) => state.categories.loading);
  const [activeKind, setActiveKind] = useState<CategoryKind>('expense');

  const resolveIconName = (icon?: string | null): keyof typeof Ionicons.glyphMap => {
    if (!icon) {
      return 'pricetag';
    }
    return icon in Ionicons.glyphMap ? (icon as keyof typeof Ionicons.glyphMap) : 'pricetag';
  };

  useEffect(() => {
    dispatch(fetchCategories())
      .unwrap()
      .catch(() => Alert.alert(t('common.error'), t('categories.loadFailed')));
  }, [dispatch]);

  const filtered = useMemo(
    () => categories.filter((item) => item.kind === activeKind),
    [categories, activeKind]
  );

  const resolveTint = (color?: string | null) => {
    if (!color) {
      return '#F1F5F9';
    }
    const hex = color.replace('#', '');
    const normalized = hex.length === 3
      ? hex.split('').map((ch) => ch + ch).join('')
      : hex.padEnd(6, '0').slice(0, 6);
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, 0.12)`;
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('categories.title')}</Text>
          <Text style={styles.subtitle}>
            {t('categories.subtitle')}
          </Text>
        </View>

        <View style={styles.segmented}>
          <Pressable
            style={[styles.segmentedItem, activeKind === 'expense' && styles.segmentedItemActive]}
            onPress={() => setActiveKind('expense')}>
            <Text style={[styles.segmentedText, activeKind === 'expense' && styles.segmentedTextActive]}>
              {t('categories.expense')}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.segmentedItem, activeKind === 'income' && styles.segmentedItemActive]}
            onPress={() => setActiveKind('income')}>
            <Text style={[styles.segmentedText, activeKind === 'income' && styles.segmentedTextActive]}>
              {t('categories.income')}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.segmentedItem, activeKind === 'system' && styles.segmentedItemActive]}
            onPress={() => setActiveKind('system')}>
            <Text style={[styles.segmentedText, activeKind === 'system' && styles.segmentedTextActive]}>
              {t('categories.system')}
            </Text>
          </Pressable>
        </View>

        {loading && <Text style={styles.muted}>{t('common.loading')}</Text>}
        {!loading && filtered.length === 0 && (
          <Text style={styles.muted}>{t('categories.empty')}</Text>
        )}

        <View style={styles.grid}>
          {filtered.map((item) => {
            const tint = resolveTint(item.color);
            return (
              <Pressable
                key={item.id}
                style={[styles.pill, { borderColor: item.color ?? '#E2E8F0', backgroundColor: tint }]}
                onPress={() => router.push(`/categories/${item.id}`)}>
                <View style={[styles.pillIcon, { backgroundColor: tint }]}>
                  <Ionicons
                    name={resolveIconName(item.icon)}
                    size={18}
                    color={item.color ?? '#0F172A'}
                  />
                </View>
                <Text style={[styles.pillText, { color: item.color ?? '#0F172A' }]}>{item.name}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Pressable style={styles.fab} onPress={() => router.push('/categories/new')}>
        <Ionicons name="add" size={24} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F7FB',
  },
  container: {
    padding: 24,
    paddingBottom: 120,
    gap: 18,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
    borderRadius: 16,
    padding: 4,
  },
  segmentedItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
  },
  segmentedItemActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  segmentedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  segmentedTextActive: {
    color: '#111827',
  },
  muted: {
    color: '#64748B',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  pill: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  pillIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 14,
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 28,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
});
