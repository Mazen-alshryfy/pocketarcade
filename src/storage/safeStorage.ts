/**
 * LocalStorage wrapper that never throws. If storage is unavailable
 * (private mode, disabled cookies, quota exceeded) it falls back to memory
 * so the app keeps working for the current session.
 */
const PREFIX = 'pocketarcade:v1:';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}

function probe(store: KeyValueStore | undefined): store is KeyValueStore {
  if (!store) return false;
  try {
    const k = `${PREFIX}__probe__`;
    store.setItem(k, '1');
    store.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

let backing: KeyValueStore;
let persistent: boolean;

export function initStorage(store?: KeyValueStore): void {
  let candidate = store;
  if (!candidate) {
    try {
      candidate = globalThis.localStorage;
    } catch {
      candidate = undefined;
    }
  }
  persistent = probe(candidate);
  backing = persistent ? candidate! : memoryStore();
}

initStorage();

/** True when data will survive a reload. */
export const isPersistent = (): boolean => persistent;

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = backing.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    backing.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage revoked mid-session: degrade to memory.
    if (persistent) {
      persistent = false;
      const mem = memoryStore();
      mem.setItem(PREFIX + key, JSON.stringify(value));
      backing = mem;
    }
  }
}

/** Remove every PocketArcade key (leaves other sites' data alone). */
export function clearAll(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < backing.length; i++) {
      const k = backing.key(i);
      if (k?.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach((k) => backing.removeItem(k));
  } catch {
    // ignore
  }
}
