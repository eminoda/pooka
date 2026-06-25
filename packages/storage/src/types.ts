export type StorageKey =
  | { type: 'project'; id: string }
  | { type: 'document'; id: string }
  | { type: 'conversation'; id: string }
  | { type: 'history'; documentId: string; revision: number }

export interface StorageAdapter {
  read<T>(key: StorageKey): Promise<T | null>
  write<T>(key: StorageKey, value: T): Promise<void>
  remove(key: StorageKey): Promise<void>
}
