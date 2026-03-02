import { getAll, getFirst, run } from '@/database/client';
import { Category, CategoryInsert, CategoryUpdate } from '@/types/models';
import { uuid } from '@/utils/id';

export async function create(input: CategoryInsert): Promise<string> {
  const id = input.id ?? uuid();
  const createdAt = input.created_at ?? Date.now();

  await run(
    `INSERT INTO categories
      (id, name, icon, color, kind, is_favorite, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.name,
      input.icon ?? null,
      input.color ?? null,
      input.kind,
      input.is_favorite ?? 0,
      input.sort_order ?? 0,
      createdAt,
    ]
  );

  return id;
}

export async function update(id: string, updates: CategoryUpdate): Promise<void> {
  const fields: string[] = [];
  const values: Array<string | number | null> = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(updates.name);
  }
  if (updates.icon !== undefined) {
    fields.push('icon = ?');
    values.push(updates.icon ?? null);
  }
  if (updates.color !== undefined) {
    fields.push('color = ?');
    values.push(updates.color ?? null);
  }
  if (updates.kind !== undefined) {
    fields.push('kind = ?');
    values.push(updates.kind);
  }
  if (updates.is_favorite !== undefined) {
    fields.push('is_favorite = ?');
    values.push(updates.is_favorite);
  }
  if (updates.sort_order !== undefined) {
    fields.push('sort_order = ?');
    values.push(updates.sort_order);
  }

  if (fields.length === 0) {
    return;
  }

  values.push(id);
  await run(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function remove(id: string): Promise<void> {
  await run('DELETE FROM categories WHERE id = ?', [id]);
}

export async function getById(id: string): Promise<Category | null> {
  return getFirst<Category>('SELECT * FROM categories WHERE id = ?', [id]);
}

export async function listAll(): Promise<Category[]> {
  return getAll<Category>('SELECT * FROM categories ORDER BY sort_order ASC, name ASC');
}

export async function listFavorites(): Promise<Category[]> {
  return getAll<Category>(
    'SELECT * FROM categories WHERE is_favorite = 1 ORDER BY sort_order ASC, name ASC'
  );
}
