import type { Database, SqlJsStatic } from 'sql.js';
import type { Db, SqlParam } from './types';

/**
 * Adaptador sql.js (SQLite compilado a WebAssembly). Se usa en la PWA y en los tests,
 * con el mismo esquema y el mismo SQL que la app nativa.
 * `persist` se llama después de cada escritura confirmada y se espera antes de resolver,
 * así un registro nunca se informa como guardado si no llegó al almacenamiento.
 */
export function createSqlJsDb(SQL: SqlJsStatic, initial: Uint8Array | null, persist: (bytes: Uint8Array) => Promise<void>): Db & { raw: Database } {
  const raw = initial ? new SQL.Database(initial) : new SQL.Database();
  raw.exec('PRAGMA foreign_keys = ON;');
  let txDepth = 0;
  let queue: Promise<unknown> = Promise.resolve();

  const save = async () => {
    if (txDepth === 0) await persist(raw.export());
  };

  /** Serializa operaciones para que las transacciones no se intercalen. */
  function serial<T>(fn: () => Promise<T>): Promise<T> {
    if (txDepth > 0) return fn();
    const p = queue.then(fn, fn);
    queue = p.catch(() => undefined);
    return p;
  }

  function all<T>(sql: string, params: SqlParam[] = []): T[] {
    const stmt = raw.prepare(sql);
    try {
      stmt.bind(params);
      const out: T[] = [];
      while (stmt.step()) out.push(stmt.getAsObject() as T);
      return out;
    } finally {
      stmt.free();
    }
  }

  const db: Db & { raw: Database } = {
    raw,
    run: (sql, params = []) =>
      serial(async () => {
        raw.run(sql, params);
        await save();
      }),
    all: (sql, params = []) => serial(async () => all(sql, params)),
    first: (sql, params = []) => serial(async () => (all(sql, params)[0] as never) ?? null),
    exec: (sql) =>
      serial(async () => {
        raw.exec(sql);
        await save();
      }),
    transaction: (fn) =>
      serial(async () => {
        raw.exec('BEGIN');
        txDepth++;
        try {
          await fn();
          txDepth--;
          raw.exec('COMMIT');
        } catch (e) {
          txDepth--;
          raw.exec('ROLLBACK');
          throw e;
        }
        await save();
      }),
  };
  return db;
}
