const STORAGE_PREFIX = 'boardmate:v1:';

export interface VersionedEnvelope<T> {
  version: 1;
  updatedAt: number;
  expiresAt?: number;
  data: T;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export const storageManager = {
  buildKey(namespace: string): string {
    return `${STORAGE_PREFIX}${namespace}`;
  },

  get<T>(namespace: string): T | null {
    if (!isBrowser()) return null;
    const key = this.buildKey(namespace);
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as VersionedEnvelope<T>;
      if (!parsed || parsed.version !== 1 || !('data' in parsed)) {
        window.localStorage.removeItem(key);
        return null;
      }
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        window.localStorage.removeItem(key);
        return null;
      }
      return parsed.data;
    } catch {
      // Recover safely from corrupted JSON
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore storage errors
      }
      return null;
    }
  },

  getEnvelope<T>(namespace: string): VersionedEnvelope<T> | null {
    if (!isBrowser()) return null;
    const key = this.buildKey(namespace);
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as VersionedEnvelope<T>;
      if (!parsed || parsed.version !== 1 || !('data' in parsed)) {
        window.localStorage.removeItem(key);
        return null;
      }
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        window.localStorage.removeItem(key);
        return null;
      }
      return parsed;
    } catch {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore
      }
      return null;
    }
  },

  set<T>(namespace: string, data: T, ttlMs?: number): boolean {
    if (!isBrowser()) return false;
    const key = this.buildKey(namespace);
    const envelope: VersionedEnvelope<T> = {
      version: 1,
      updatedAt: Date.now(),
      ...(ttlMs ? { expiresAt: Date.now() + ttlMs } : {}),
      data,
    };
    try {
      window.localStorage.setItem(key, JSON.stringify(envelope));
      return true;
    } catch {
      return false;
    }
  },

  remove(namespace: string): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.removeItem(this.buildKey(namespace));
    } catch {
      // Ignore
    }
  },

  clearNamespacePrefix(prefix: string): void {
    if (!isBrowser()) return;
    const fullPrefix = this.buildKey(prefix);
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(fullPrefix)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  },
};
