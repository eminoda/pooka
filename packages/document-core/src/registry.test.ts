import { describe, expect, it } from 'vitest'
import {
  createBuiltinFeatureRegistry,
  createBuiltinNodeRegistry,
} from './builtin-definitions'
import { createCrudDocument } from './sample-document'
import { applyDocumentTransaction } from './transaction'
import { validateDocument } from './validation'
import { findNode } from './tree'

describe('definition registries', () => {
  it('resolves built-in node and feature definitions', () => {
    expect(createBuiltinNodeRegistry().resolve('data-table', 1)?.type).toBe(
      'data-table',
    )
    expect(
      createBuiltinFeatureRegistry().resolve('table.pagination', 1)?.type,
    ).toBe('table.pagination')
    expect(
      createBuiltinFeatureRegistry().resolve('table.sorting', 1)?.type,
    ).toBe('table.sorting')
    expect(
      createBuiltinFeatureRegistry().resolve('table.filter', 1)?.type,
    ).toBe('table.filter')
    expect(
      createBuiltinFeatureRegistry().resolve('table.advancedSearch', 1)?.type,
    ).toBe('table.advancedSearch')
    expect(
      createBuiltinFeatureRegistry().resolve('table.selection', 1)?.type,
    ).toBe('table.selection')
    expect(
      createBuiltinFeatureRegistry().resolve('table.columnVisibility', 1)?.type,
    ).toBe('table.columnVisibility')
    expect(
      createBuiltinFeatureRegistry().resolve('table.batchActions', 1)?.type,
    ).toBe('table.batchActions')
    expect(
      createBuiltinFeatureRegistry().resolve('table.rowActions', 1)?.type,
    ).toBe('table.rowActions')
  })

  it('validates pagination feature config', () => {
    const document = createCrudDocument()
    const table = findNode(document.root, 'table_users')?.node
    if (!table?.features?.[0]) throw new Error('Fixture is invalid')
    table.features[0].config.defaultPageSize = 0

    expect(validateDocument(document)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'DOCUMENT_FEATURE_CONFIG_INVALID',
        }),
      ]),
    )
  })

  it('adds, updates and removes a feature through transactions', () => {
    const document = createCrudDocument()
    const table = findNode(document.root, 'table_users')?.node
    if (!table) throw new Error('Fixture is invalid')
    table.features = []

    const added = applyDocumentTransaction(document, {
      id: 'tx_feature_add',
      baseRevision: 0,
      operations: [{
        op: 'feature.add',
        nodeId: table.id,
        feature: {
          type: 'table.pagination',
          version: 1,
          config: {
            mode: 'client',
            defaultPageSize: 10,
            pageSizeOptions: [10, 20],
          },
        },
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })
    expect(added.ok).toBe(true)
    if (!added.ok) return

    const updated = applyDocumentTransaction(added.document, {
      id: 'tx_feature_update',
      baseRevision: 1,
      operations: [{
        op: 'feature.update',
        nodeId: table.id,
        featureType: 'table.pagination',
        config: { defaultPageSize: 20 },
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })
    expect(updated.ok).toBe(true)
    if (!updated.ok) return
    expect(
      findNode(updated.document.root, 'table_users')?.node.features?.[0]?.config
        .defaultPageSize,
    ).toBe(20)

    const removed = applyDocumentTransaction(updated.document, {
      id: 'tx_feature_remove',
      baseRevision: 2,
      operations: [{
        op: 'feature.remove',
        nodeId: table.id,
        featureType: 'table.pagination',
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })
    expect(removed.ok).toBe(true)
    if (!removed.ok) return
    expect(findNode(removed.document.root, 'table_users')?.node.features).toEqual(
      [],
    )
  })
})
