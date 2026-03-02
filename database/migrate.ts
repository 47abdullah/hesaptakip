import { getDb } from './client';
import { up as up001 } from './migrations/001_init';
import { up as up002 } from './migrations/002_indexes';
import { up as up003 } from './migrations/003_goal_transactions';

type Migration = {
  id: number;
  up: (db: ReturnType<typeof getDb>) => Promise<void>;
};

const migrations: Migration[] = [
  { id: 1, up: up001 },
  { id: 2, up: up002 },
  { id: 3, up: up003 },
];

export async function migrate(): Promise<void> {
  const db = getDb();
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );
  `);

  const row = await db.getFirstAsync<{ version: number }>(
    'SELECT MAX(version) as version FROM schema_version'
  );
  const currentVersion = row?.version ?? 0;

  for (const migration of migrations) {
    if (migration.id > currentVersion) {
      await db.execAsync('BEGIN');
      try {
        await migration.up(db);
        await db.runAsync(
          'INSERT INTO schema_version (version, applied_at) VALUES (?, ?)',
          [migration.id, Date.now()]
        );
        await db.execAsync('COMMIT');
      } catch (error) {
        await db.execAsync('ROLLBACK');
        throw error;
      }
    }
  }
}
