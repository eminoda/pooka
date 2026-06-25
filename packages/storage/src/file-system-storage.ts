import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { StorageAdapter, StorageKey } from './types'

const safeIdPattern = /^[a-zA-Z0-9_-]+$/

export class FileSystemStorageAdapter implements StorageAdapter {
  readonly root: string

  constructor(root: string) {
    this.root = path.resolve(root)
  }

  async read<T>(key: StorageKey): Promise<T | null> {
    try {
      return JSON.parse(await readFile(this.resolveKey(key), 'utf8')) as T
    } catch (error) {
      if (isNodeError(error) && error.code === 'ENOENT') return null
      throw error
    }
  }

  async write<T>(key: StorageKey, value: T): Promise<void> {
    const target = this.resolveKey(key)
    await mkdir(path.dirname(target), { recursive: true })
    const temporary = `${target}.${crypto.randomUUID()}.tmp`
    await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
    await rename(temporary, target)
  }

  async remove(key: StorageKey): Promise<void> {
    await rm(this.resolveKey(key), { force: true })
  }

  private resolveKey(key: StorageKey): string {
    const parts = keyParts(key)
    for (const part of parts) {
      if (!safeIdPattern.test(part)) throw new Error(`Unsafe storage id: ${part}`)
    }

    const target = path.resolve(this.root, ...parts) + '.json'
    if (!target.startsWith(`${this.root}${path.sep}`)) {
      throw new Error('Storage path escaped its root')
    }
    return target
  }
}

function keyParts(key: StorageKey): string[] {
  switch (key.type) {
    case 'project':
      return ['projects', key.id]
    case 'document':
      return ['documents', key.id]
    case 'conversation':
      return ['conversations', key.id]
    case 'history':
      return ['history', key.documentId, String(key.revision)]
  }
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error
}
