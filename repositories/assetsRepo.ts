import { getAll, getFirst, run } from '@/database/client';
import { Asset, AssetInsert, AssetUpdate } from '@/types/models';
import { uuid } from '@/utils/id';

export async function create(input: AssetInsert): Promise<string> {
  const id = input.id ?? uuid();
  const createdAt = input.created_at ?? Date.now();

  await run(
    `INSERT INTO assets
      (id, symbol, name, unit, currency, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, input.symbol, input.name, input.unit, input.currency ?? 'TRY', createdAt]
  );

  return id;
}

export async function update(id: string, updates: AssetUpdate): Promise<void> {
  const fields: string[] = [];
  const values: Array<string | number> = [];

  if (updates.symbol !== undefined) {
    fields.push('symbol = ?');
    values.push(updates.symbol);
  }
  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(updates.name);
  }
  if (updates.unit !== undefined) {
    fields.push('unit = ?');
    values.push(updates.unit);
  }
  if (updates.currency !== undefined) {
    fields.push('currency = ?');
    values.push(updates.currency);
  }

  if (fields.length === 0) {
    return;
  }

  values.push(id);
  await run(`UPDATE assets SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function remove(id: string): Promise<void> {
  await run('DELETE FROM assets WHERE id = ?', [id]);
}

export async function getById(id: string): Promise<Asset | null> {
  return getFirst<Asset>('SELECT * FROM assets WHERE id = ?', [id]);
}

export async function listAllAssets(): Promise<Asset[]> {
  return getAll<Asset>('SELECT * FROM assets ORDER BY symbol ASC');
}
