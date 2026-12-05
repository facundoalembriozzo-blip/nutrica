import * as SQLite from 'expo-sqlite';
import { migrate } from './schema';
import type { Db, SqlParam } from './types';

/** Base de datos nativa (Android / iOS): SQLite en el almacenamiento interno de la app. */
export async function openDb(): Promise<Db> {
  const native = await SQLite.openDatabaseAsync('nutrica.db');
  await native.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  let txDepth = 0;
  let queue: Promise<unknown> = Promise.resolve();
  function serial<T>(fn: () => Promise<T>): Promise<T> {
    if (txDepth > 0) return fn();
    const p = queue.then(fn, fn);
    queue = p.catch(() => undefined);
    return p;
  }
  const db: Db = {
    run: (sql, params: SqlParam[] = []) => serial(async () => { await native.runAsync(sql, params); }),
    all: <T,>(sql: string, params: SqlParam[] = []) => serial(() => native.getAllAsync<T>(sql, params)),
    first: <T,>(sql: string, params: SqlParam[] = []) => serial(() => native.getFirstAsync<T>(sql, params)),
    exec: (sql) => serial(() => native.execAsync(sql)),
    transaction: (fn) =>
      serial(async () => {
        await native.execAsync('BEGIN');
        txDepth++;
        try {
          await fn();
          txDepth--;
          await native.execAsync('COMMIT');
        } catch (e) {
          txDepth--;
          await native.execAsync('ROLLBACK');
          throw e;
        }
      }),
  };
  await migrate(db);
  return db;
}
