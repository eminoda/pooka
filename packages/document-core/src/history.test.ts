import { describe, expect, it } from 'vitest'
import { DocumentHistory } from './history'
import { createCrudDocument } from './sample-document'
import { findNode } from './tree'

describe('DocumentHistory', () => {
  it('undoes and redoes a transaction using inverse operations', () => {
    const history = new DocumentHistory(createCrudDocument())

    const committed = history.commit({
      id: 'tx_title',
      baseRevision: 0,
      operations: [{
        op: 'node.props.update',
        nodeId: 'page_users',
        changes: { title: '客户管理' },
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })

    expect(committed.ok).toBe(true)
    expect(history.document.root.props.title).toBe('客户管理')
    expect(history.canUndo).toBe(true)

    const undone = history.undo()
    expect(undone?.ok).toBe(true)
    expect(history.document.root.props.title).toBe('用户管理')
    expect(history.canRedo).toBe(true)

    const redone = history.redo()
    expect(redone?.ok).toBe(true)
    expect(history.document.root.props.title).toBe('客户管理')
  })

  it('restores removed table columns at the original index', () => {
    const history = new DocumentHistory(createCrudDocument())
    history.commit({
      id: 'tx_remove_column',
      baseRevision: 0,
      operations: [{
        op: 'node.remove',
        nodeId: 'column_name',
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
      },
    })

    expect(findNode(history.document.root, 'table_users')?.node.children?.[0]?.id).toBe(
      'column_email',
    )
    history.undo()
    expect(findNode(history.document.root, 'table_users')?.node.children?.[0]?.id).toBe(
      'column_name',
    )
  })
})
