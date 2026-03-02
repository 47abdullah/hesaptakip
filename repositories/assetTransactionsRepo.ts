import { getAll, getFirst, run } from '@/database/client';
import {
  AssetTransaction,
  AssetTransactionInsert,
  AssetTransactionUpdate,
} from '@/types/models';
import { uuid } from '@/utils/id';

export async function create(input: AssetTransactionInsert): Promise<string> {
  const id = input.id ?? uuid();
  const createdAt = input.created_at ?? Date.now();

  await run(
    `INSERT INTO asset_transactions
      (id, asset_id, type, quantity, price_per_unit, total_value, fee, date, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.asset_id,
      input.type,
      input.quantity,
      input.price_per_unit,
      input.total_value,
      input.fee ?? 0,
      input.date,
      input.note ?? null,
      createdAt,
    ]
  );

  return id;
}

export async function update(id: string, updates: AssetTransactionUpdate): Promise<void> {
  const fields: string[] = [];
  const values: Array<string | number | null> = [];

  if (updates.asset_id !== undefined) {
    fields.push('asset_id = ?');
    values.push(updates.asset_id);
  }
  if (updates.type !== undefined) {
    fields.push('type = ?');
    values.push(updates.type);
  }
  if (updates.quantity !== undefined) {
    fields.push('quantity = ?');
    values.push(updates.quantity);
  }
  if (updates.price_per_unit !== undefined) {
    fields.push('price_per_unit = ?');
    values.push(updates.price_per_unit);
  }
  if (updates.total_value !== undefined) {
    fields.push('total_value = ?');
    values.push(updates.total_value);
  }
  if (updates.fee !== undefined) {
    fields.push('fee = ?');
    values.push(updates.fee);
  }
  if (updates.date !== undefined) {
    fields.push('date = ?');
    values.push(updates.date);
  }
  if (updates.note !== undefined) {
    fields.push('note = ?');
    values.push(updates.note ?? null);
  }

  if (fields.length === 0) {
    return;
  }

  values.push(id);
  await run(`UPDATE asset_transactions SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function remove(id: string): Promise<void> {
  await run('DELETE FROM asset_transactions WHERE id = ?', [id]);
}

export async function getById(id: string): Promise<AssetTransaction | null> {
  return getFirst<AssetTransaction>('SELECT * FROM asset_transactions WHERE id = ?', [id]);
}

export async function listByAsset(
  assetId: string,
  fromDate: number,
  toDate: number
): Promise<AssetTransaction[]> {
  return getAll<AssetTransaction>(
    'SELECT * FROM asset_transactions WHERE asset_id = ? AND date BETWEEN ? AND ? ORDER BY date DESC',
    [assetId, fromDate, toDate]
  );
}

export async function computeHoldings(assetId: string): Promise<number> {
  const row = await getFirst<{ quantity: number }>(
    `SELECT
      COALESCE(SUM(CASE WHEN type = 'buy' THEN quantity ELSE -quantity END), 0) as quantity
     FROM asset_transactions
     WHERE asset_id = ?`,
    [assetId]
  );

  return row?.quantity ?? 0;
}

export async function computeAvgCost(assetId: string): Promise<number> {
  const row = await getFirst<{ total: number; quantity: number }>(
    `SELECT
      COALESCE(SUM(CASE WHEN type = 'buy' THEN total_value + fee ELSE 0 END), 0) as total,
      COALESCE(SUM(CASE WHEN type = 'buy' THEN quantity ELSE 0 END), 0) as quantity
     FROM asset_transactions
     WHERE asset_id = ?`,
    [assetId]
  );

  if (!row || row.quantity === 0) {
    return 0;
  }
  return row.total / row.quantity;
}
