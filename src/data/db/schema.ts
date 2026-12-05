import type { Db } from './types';

/** Migraciones versionadas. Nunca modificar una migración publicada: agregar una nueva. */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS foods (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    brand TEXT,
    data TEXT NOT NULL,          -- JSON completo del alimento (Food)
    origin TEXT NOT NULL,        -- 'user' | 'recipe' | 'cache'
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_foods_origin ON foods(origin);

  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY NOT NULL,
    date TEXT NOT NULL,
    meal TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    food_id TEXT,
    data TEXT NOT NULL           -- JSON del LogEntry con la copia de la composición
  );
  CREATE INDEX IF NOT EXISTS idx_entries_date ON entries(date);

  CREATE TABLE IF NOT EXISTS recipes (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    data TEXT NOT NULL,          -- JSON RecipeInput
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS favorites (
    food_id TEXT PRIMARY KEY NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS recents (
    food_id TEXT PRIMARY KEY NOT NULL,
    used_at INTEGER NOT NULL,
    uses INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS api_cache (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL,
    stored_at INTEGER NOT NULL
  );
  `,
];

export async function migrate(db: Db): Promise<void> {
  await db.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL);');
  const row = await db.first<{ version: number }>('SELECT version FROM schema_version LIMIT 1');
  let current = row?.version ?? 0;
  if (!row) await db.run('INSERT INTO schema_version (version) VALUES (0)');
  while (current < MIGRATIONS.length) {
    const sql = MIGRATIONS[current];
    const next = current + 1;
    await db.transaction(async () => {
      await db.exec(sql);
      await db.run('UPDATE schema_version SET version = ?', [next]);
    });
    current = next;
  }
}

export const SCHEMA_VERSION = MIGRATIONS.length;
