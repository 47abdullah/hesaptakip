import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { t } from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { deleteCategory, fetchCategoryById, updateCategory } from '@/store/slices/categoriesSlice';
import { CategoryKind } from '@/types/models';

export default function CategoryDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const categoryId = Array.isArray(id) ? id[0] : id;

  const dispatch = useAppDispatch();
  const category = useAppSelector((state) => state.categories.current);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [color, setColor] = useState('');
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [saving, setSaving] = useState(false);

  const colorOptions = useMemo(
    () => [
      '#38BDF8',
      '#60A5FA',
      '#A78BFA',
      '#F472B6',
      '#F97316',
      '#F59E0B',
      '#84CC16',
      '#22C55E',
      '#14B8A6',
      '#06B6D4',
      '#F43F5E',
      '#E11D48',
    ],
    []
  );

  const iconOptions = useMemo(
    () =>
      [
        'home',
        'card',
        'car',
        'school',
        'cart',
        'shirt',
        'film',
        'receipt',
        'construct',
        'cash',
        'phone-portrait',
        'cafe',
        'fitness',
        'airplane',
      ] as Array<keyof typeof Ionicons.glyphMap>,
    []
  );

  useEffect(() => {
    if (!categoryId) {
      return;
    }
    dispatch(fetchCategoryById(categoryId))
      .unwrap()
      .then((data) => {
        if (!data) {
          Alert.alert(t('common.error'), t('categories.notFound'));
          return;
        }
        setName(data.name);
        setIcon(data.icon ?? '');
        setColor(data.color ?? '');
        setKind(data.kind);
      })
      .catch(() => {
        Alert.alert(t('common.error'), t('categories.loadFailed'));
      });
  }, [categoryId, dispatch]);

  const handleSave = async () => {
    if (!categoryId) {
      return;
    }
    if (!name.trim()) {
      Alert.alert(t('common.error'), t('categories.nameRequired'));
      return;
    }
    setSaving(true);
    try {
      await dispatch(
        updateCategory({
          id: categoryId,
          updates: {
            name: name.trim(),
            icon: icon.trim() ? icon.trim() : null,
            color: color.trim() ? color.trim() : null,
            kind,
          },
        })
      ).unwrap();
      Alert.alert(t('common.save'), t('categories.updated'));
      router.replace('/categories');
    } catch (error) {
      Alert.alert(t('common.error'), t('categories.updateFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!categoryId) {
      return;
    }
    Alert.alert(t('categories.deleteTitle'), t('categories.deletePrompt'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await dispatch(deleteCategory(categoryId)).unwrap();
            router.replace('/categories');
          } catch (error) {
            Alert.alert(t('common.error'), t('categories.deleteFailed'));
          }
        },
      },
    ]);
  };

  if (!category) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.muted}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{t('categories.editTitle')}</Text>

      <View style={styles.segmented}>
        <Pressable
          style={[styles.segmentedItem, kind === 'expense' && styles.segmentedItemActive]}
          onPress={() => setKind('expense')}>
          <Text style={[styles.segmentedText, kind === 'expense' && styles.segmentedTextActive]}>
            {t('categories.expense')}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentedItem, kind === 'income' && styles.segmentedItemActive]}
          onPress={() => setKind('income')}>
          <Text style={[styles.segmentedText, kind === 'income' && styles.segmentedTextActive]}>
            {t('categories.income')}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentedItem, kind === 'system' && styles.segmentedItemActive]}
          onPress={() => setKind('system')}>
          <Text style={[styles.segmentedText, kind === 'system' && styles.segmentedTextActive]}>
            {t('categories.system')}
          </Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>{t('categories.nameLabel')}</Text>
        <TextInput value={name} onChangeText={setName} style={styles.input} />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.label}>{t('categories.iconLabel')}</Text>
          <Pressable onPress={() => setIcon('')}>
            <Text style={styles.clearText}>{t('common.clear')}</Text>
          </Pressable>
        </View>
        <View style={styles.iconGrid}>
          {iconOptions.map((item) => {
            const selected = icon === item;
            return (
              <Pressable
                key={item}
                style={[styles.iconOption, selected && styles.iconOptionActive]}
                onPress={() => setIcon(item)}>
                <Ionicons
                  name={item}
                  size={20}
                  color={selected ? '#111827' : '#6B7280'}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.label}>{t('categories.colorLabel')}</Text>
          <Pressable onPress={() => setColor('')}>
            <Text style={styles.clearText}>{t('common.clear')}</Text>
          </Pressable>
        </View>
        <View style={styles.colorGrid}>
          {colorOptions.map((item) => {
            const selected = color === item;
            return (
              <Pressable
                key={item}
                style={[styles.colorOption, { backgroundColor: item }, selected && styles.colorOptionActive]}
                onPress={() => setColor(item)}
              />
            );
          })}
        </View>
      </View>

      <Pressable
        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={saving}>
        <Text style={styles.saveButtonText}>
          {saving ? t('common.saving') : t('common.save')}
        </Text>
      </Pressable>

      <Pressable style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteButtonText}>{t('categories.deleteAction')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  muted: {
    color: '#64748B',
  },
  container: {
    padding: 24,
    gap: 16,
    backgroundColor: '#F8FAFC',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
  },
  segmentedItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  segmentedItemActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentedTextActive: {
    color: '#0F172A',
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  iconOption: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  iconOptionActive: {
    borderColor: '#111827',
    backgroundColor: '#F3F4F6',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorOption: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  colorOptionActive: {
    borderColor: '#111827',
  },
  saveButton: {
    marginTop: 8,
    backgroundColor: '#1F6FEB',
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
  deleteButton: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  deleteButtonText: {
    color: '#B91C1C',
    fontWeight: '700',
  },
});
