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
})
