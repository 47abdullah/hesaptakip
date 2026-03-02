import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync('pusula.db');
    db.execAsync('PRAGMA foreign_keys = ON;');
  }
  return db;
}

export async function exec(sql: string): Promise<void> {
  const database = getDb();
  await database.execAsync(sql);
}

export async function run(
  sql: string,
  params: SQLite.SQLiteBindParams = []
): Promise<SQLite.SQLiteRunResult> {
  const database = getDb();
  return database.runAsync(sql, params);
}

export async function getAll<T>(
  sql: string,
  params: SQLite.SQLiteBindParams = []
): Promise<T[]> {
  const database = getDb();
  return database.getAllAsync<T>(sql, params);
}

export async function getFirst<T>(
  sql: string,
  params: SQLite.SQLiteBindParams = []
): Promise<T | null> {
  const database = getDb();
  const row = await database.getFirstAsync<T>(sql, params);
  return row ?? null;
}

export async function withTransaction<T>(
  fn: (database: SQLite.SQLiteDatabase) => Promise<T>
): Promise<T> {
  const database = getDb();
  await database.execAsync('BEGIN');
  try {
    const result = await fn(database);
    await database.execAsync('COMMIT');
    return result;
  } catch (error) {
    await database.execAsync('ROLLBACK');
    throw error;
  }
}
