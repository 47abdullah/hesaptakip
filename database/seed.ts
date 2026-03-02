import { getDb } from './client';
import { uuid } from '@/utils/id';

export async function seedDefaultCategories(): Promise<void> {
  const db = getDb();
  const existing = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM categories'
  );
  if ((existing?.count ?? 0) > 0) {
    return;
  }

  const now = Date.now();
  const categories = [
    {
      id: uuid(),
      name: 'Kira',
      icon: 'home',
      color: '#F97316',
      kind: 'expense',
      is_favorite: 1,
      sort_order: 1,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Market',
      icon: 'cart',
      color: '#22C55E',
      kind: 'expense',
      is_favorite: 1,
      sort_order: 2,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Faturalar',
      icon: 'receipt',
      color: '#0EA5E9',
      kind: 'expense',
      is_favorite: 0,
      sort_order: 3,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Ula\u015f\u0131m',
      icon: 'car',
      color: '#64748B',
      kind: 'expense',
      is_favorite: 0,
      sort_order: 4,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Yemek',
      icon: 'restaurant',
      color: '#E11D48',
      kind: 'expense',
      is_favorite: 0,
      sort_order: 5,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Al\u0131\u015fveri\u015f',
      icon: 'bag',
      color: '#8B5CF6',
      kind: 'expense',
      is_favorite: 0,
      sort_order: 6,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Sa\u011fl\u0131k',
      icon: 'medkit',
      color: '#16A34A',
      kind: 'expense',
      is_favorite: 0,
      sort_order: 7,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Maa\u015f',
      icon: 'cash',
      color: '#10B981',
      kind: 'income',
      is_favorite: 1,
      sort_order: 101,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Prim',
      icon: 'gift',
      color: '#F59E0B',
      kind: 'income',
      is_favorite: 0,
      sort_order: 102,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Faiz',
      icon: 'trending-up',
      color: '#0EA5E9',
      kind: 'income',
      is_favorite: 0,
      sort_order: 103,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'Alt\u0131n',
      icon: 'ellipse',
      color: '#FACC15',
      kind: 'system',
      is_favorite: 0,
      sort_order: 201,
      created_at: now,
    },
    {
      id: uuid(),
      name: 'D\u00f6viz',
      icon: 'swap-horizontal',
      color: '#06B6D4',
      kind: 'system',
      is_favorite: 0,
      sort_order: 202,
      created_at: now,
    },
  ];

  await db.execAsync('BEGIN');
  try {
    for (const item of categories) {
      await db.runAsync(
        `INSERT INTO categories
          (id, name, icon, color, kind, is_favorite, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.name,
          item.icon,
          item.color,
          item.kind,
          item.is_favorite,
          item.sort_order,
          item.created_at,
        ]
      );
    }
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

export async function seedDefaultAssets(): Promise<void> {
  const db = getDb();
  const existing = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM assets'
  );
  if ((existing?.count ?? 0) > 0) {
    return;
  }

  const now = Date.now();
  const assets = [
    { id: uuid(), symbol: 'XAU', name: 'Gold', unit: 'gram', currency: 'TRY', created_at: now },
    { id: uuid(), symbol: 'USD', name: 'US Dollar', unit: 'unit', currency: 'TRY', created_at: now },
    { id: uuid(), symbol: 'EUR', name: 'Euro', unit: 'unit', currency: 'TRY', created_at: now },
  ];

  await db.execAsync('BEGIN');
  try {
    for (const item of assets) {
      await db.runAsync(
        `INSERT INTO assets
          (id, symbol, name, unit, currency, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.symbol,
          item.name,
          item.unit,
          item.currency,
          item.created_at,
        ]
      );
    }
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}
