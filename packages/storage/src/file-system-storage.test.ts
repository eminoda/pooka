import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FileSystemStorageAdapter } from './file-system-storage'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

describe('FileSystemStorageAdapter', () => {
  it('writes, reads and removes JSON records', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pooka-storage-'))
    roots.push(root)
    const storage = new FileSystemStorageAdapter(root)
    const key = { type: 'document', id: 'users' } as const

    await storage.write(key, { revision: 1 })
    expect(await storage.read(key)).toEqual({ revision: 1 })

    await storage.remove(key)
    expect(await storage.read(key)).toBeNull()
  })

  it('rejects unsafe ids', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pooka-storage-'))
    roots.push(root)
    const storage = new FileSystemStorageAdapter(root)

    await expect(
      storage.write({ type: 'document', id: '../escape' }, {}),
    ).rejects.toThrow('Unsafe storage id')
  })
})
