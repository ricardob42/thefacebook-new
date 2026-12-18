import type { Entry } from './types';

const DB_NAME = 'thefacebook-local-v2';
const STORE = 'posts';

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('This browser does not support local storage.'));
  }
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    let abandoned = false;
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      if (abandoned) {
        request.result.close();
        return;
      }
      request.result.onversionchange = () => {
        request.result.close();
        dbPromise = null;
      };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error('Could not open the local database.'));
    request.onblocked = () => {
      abandoned = true;
      reject(new Error('The local database is blocked by another tab.'));
    };
  }).catch((error: unknown) => {
    dbPromise = null;
    throw error;
  });
  return dbPromise;
}

async function run<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T> | undefined
): Promise<T | undefined> {
  const db = await open();
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    let request: IDBRequest<T> | undefined;
    try {
      request = work(tx.objectStore(STORE));
    } catch (error) {
      reject(error);
      return;
    }
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = () => reject(tx.error ?? new Error('The database transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('The database transaction was aborted.'));
  });
}

export async function getAll(): Promise<Entry[]> {
  const list = await run<Entry[]>('readonly', (store) => store.getAll());
  return list ?? [];
}

export function save(entry: Entry): Promise<IDBValidKey | undefined> {
  return run<IDBValidKey>('readwrite', (store) => store.put(entry));
}

export function remove(id: string): Promise<undefined> {
  return run<undefined>('readwrite', (store) => store.delete(id));
}

export function replaceAll(list: readonly Entry[]): Promise<undefined> {
  return run<undefined>('readwrite', (store) => {
    store.clear();
    for (const entry of list) store.put(entry);
    return undefined;
  });
}
