import { describe, expect, it } from 'vitest'
import { createCrudDocument } from './sample-document'
import { addTableColumn } from './table-tools'
import { applyDocumentTransaction } from './transaction'
import { findNode } from './tree'

describe('document transaction', () => {
  it('adds a stable table-column node and increments revision', () => {
    const document = createCrudDocument()
    const result = addTableColumn(document, {
      tableId: 'table_users',
      column: {
        id: 'column_phone',
        field: 'phone',
        title: '手机号',
        valueType: 'text',
      },
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.revision).toBe(1)
    expect(
      findNode(result.document.root, 'table_users')?.node.children?.at(-1),
    ).toMatchObject({
      id: 'column_phone',
      type: 'table-column',
    })
  })

  it('rejects duplicate fields atomically', () => {
    const document = createCrudDocument()
    const result = addTableColumn(document, {
      tableId: 'table_users',
      column: {
        id: 'column_name_duplicate',
        field: 'name',
        title: '重复姓名',
        valueType: 'text',
      },
    })

    expect(result.ok).toBe(false)
    expect(result.document).toEqual(document)
    expect(result.diagnostics[0]?.code).toBe('DOCUMENT_DUPLICATE_COLUMN_FIELD')
  })

  it('rejects stale revisions', () => {
    const document = createCrudDocument()
    const result = applyDocumentTransaction(document, {
      id: 'tx_stale',
      baseRevision: 9,
      operations: [],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })

    expect(result.ok).toBe(false)
    expect(result.diagnostics[0]?.code).toBe('DOCUMENT_REVISION_CONFLICT')
  })

  it('adds and updates top-level resources with inverse transactions', () => {
    const document = createCrudDocument()
    const added = applyDocumentTransaction(document, {
      id: 'tx_resource_add',
      baseRevision: 0,
      operations: [{
        op: 'resource.add',
        collection: 'actions',
        item: {
          id: 'action_test',
          type: 'runtime.query.invalidate',
          version: 1,
          input: { queryId: 'query_users' },
        },
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })

    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(added.document.actions.some((action) => action.id === 'action_test')).toBe(
      true,
    )
    expect(added.inverseTransaction.operations[0]).toMatchObject({
      op: 'resource.remove',
      collection: 'actions',
      id: 'action_test',
    })

    const updated = applyDocumentTransaction(added.document, {
      id: 'tx_resource_update',
      baseRevision: 1,
      operations: [{
        op: 'resource.update',
        collection: 'actions',
        id: 'action_test',
        changes: { input: { queryId: 'query_users_next' } },
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })

    expect(updated.ok).toBe(true)
    if (!updated.ok) return
    expect(
      updated.document.actions.find((action) => action.id === 'action_test')?.input,
    ).toEqual({ queryId: 'query_users_next' })
    expect(updated.inverseTransaction.operations[0]).toMatchObject({
      op: 'resource.update',
      collection: 'actions',
      id: 'action_test',
      changes: { input: { queryId: 'query_users' } },
    })
  })
})
