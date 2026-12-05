import type { SqlJsStatic } from 'sql.js';
import { migrate } from './schema';
import { createSqlJsDb } from './sqljs';
import type { Db } from './types';

/**
 * Base de datos de la PWA: el mismo SQLite (sql.js / WebAssembly) guardado en IndexedDB.
 * No requiere encabezados COOP/COEP, por lo que funciona en GitHub Pages y en Safari de iPhone.
 */
const IDB_NAME = 'nutrica';
const IDB_STORE = 'db';
const IDB_KEY = 'nutrica.sqlite';

function baseUrl(): string {
  // Expo exporta con experiments.baseUrl (p. ej. "/nutrica"); los archivos de public/ quedan debajo.
  const fromEnv = process.env.EXPO_BASE_URL ?? '';
  return fromEnv.replace(/\/$/, '');
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    document.head.appendChild(s);
  });
}

async function loadSqlJs(): Promise<SqlJsStatic> {
  const w = window as unknown as { initSqlJs?: (cfg: { locateFile: (f: string) => string }) => Promise<SqlJsStatic> };
  if (!w.initSqlJs) await loadScript(`${baseUrl()}/vendor/sql-wasm.js`);
  return w.initSqlJs!({ locateFile: (f) => `${baseUrl()}/vendor/${f}` });
}

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readBytes(): Promise<Uint8Array | null> {
  const d = await idb();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
    req.onsuccess = () => resolve(req.result ? new Uint8Array(req.result as ArrayBuffer) : null);
    req.onerror = () => reject(req.error);
  });
}

let handle: IDBDatabase | null = null;
async function writeBytes(bytes: Uint8Array): Promise<void> {
  handle ??= await idb();
  const copy = bytes.slice().buffer;
  await new Promise<void>((resolve, reject) => {
    const tx = handle!.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(copy, IDB_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function openDb(): Promise<Db> {
  // Pide almacenamiento persistente para que el navegador no borre los datos por falta de espacio.
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* opcional */
  }
  const SQL = await loadSqlJs();
  const initial = await readBytes();
  const db = createSqlJsDb(SQL, initial, writeBytes);
  await migrate(db);
  return db;
}
