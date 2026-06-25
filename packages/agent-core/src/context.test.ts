import { createCrudDocument } from '@pooka/document-core'
import { describe, expect, it } from 'vitest'
import { resolveAgentContext } from './context'

describe('resolveAgentContext', () => {
  it('creates a compact document and selection summary', () => {
    const document = createCrudDocument()
    const context = resolveAgentContext({
      document,
      tools: [],
      selectedNodeIds: ['table_users'],
    })
    expect(context.document.documentId).toBe(document.documentId)
    expect(
      context.document.nodes.some((node) => node.id === 'table_users'),
    ).toBe(true)
    expect(context.selection?.nodeIds).toEqual(['table_users'])
  })
})
