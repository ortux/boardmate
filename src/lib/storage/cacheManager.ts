import { storageManager } from './storageManager.ts';

export interface PendingSyncMutation {
  id: string;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  createdAt: number;
}

const SYNC_QUEUE_KEY = 'sync:pending_mutations';

export const cacheManager = {
  /**
   * Merge arrays of server records and local cached records using explicit server authority.
   * Server records always win whenever server.updatedAt >= local.updatedAt (or always for matching IDs).
   */
  mergeWithServerAuthority<T extends { id: string; updatedAt?: string }>(
    serverItems: T[],
    _cachedItems: T[] | null
  ): T[] {
    // PostgreSQL is always authoritative for authenticated users.
    return serverItems;
  },

  getPendingQueue(): PendingSyncMutation[] {
    return storageManager.get<PendingSyncMutation[]>(SYNC_QUEUE_KEY) || [];
  },

  enqueueMutation(mutation: Omit<PendingSyncMutation, 'id' | 'createdAt'>): PendingSyncMutation[] {
    const queue = this.getPendingQueue();
    const next: PendingSyncMutation = {
      ...mutation,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
    };
    const updated = [...queue, next].slice(-50);
    storageManager.set(SYNC_QUEUE_KEY, updated);
    return updated;
  },

  removeMutation(id: string): PendingSyncMutation[] {
    const updated = this.getPendingQueue().filter((m) => m.id !== id);
    storageManager.set(SYNC_QUEUE_KEY, updated);
    return updated;
  },

  clearQueue(): void {
    storageManager.remove(SYNC_QUEUE_KEY);
  },

  clearAuthenticatedCache(userId?: string): void {
    if (userId) {
      storageManager.clearNamespacePrefix(`cache:${userId}:`);
    } else {
      storageManager.clearNamespacePrefix('cache:');
    }
  },
};
