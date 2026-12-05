/** Interfaz mínima de base de datos compartida por Android/iOS (expo-sqlite), PWA (sql.js) y tests. */
export type SqlParam = string | number | null;

export interface Db {
  run(sql: string, params?: SqlParam[]): Promise<void>;
  all<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | null>;
  exec(sql: string): Promise<void>;
  /** Ejecuta `fn` de forma atómica: o se guardan todos los cambios o ninguno. */
  transaction(fn: () => Promise<void>): Promise<void>;
}
