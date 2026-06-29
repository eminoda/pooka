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
    expect(context.version).toBe('agent-context/v1')
    expect(context.document.documentId).toBe(document.documentId)
    expect(
      context.document.nodes.some((node) => node.id === 'table_users'),
    ).toBe(true)
    expect(context.selection?.selectedNodeId).toBe('table_users')
    expect(context.selection?.selectedNode?.type).toBe('data-table')
    expect(context.selection?.availableOperations).toContain('node.update')
  })

  it('creates a structured selection context from editor state', () => {
    const document = createCrudDocument()
    const context = resolveAgentContext({
      document,
      tools: [],
      selection: {
        selectedNodeId: 'dialog_create_user',
        hoveredNodeId: 'form_create_user',
        focusedPanel: 'ast-tree',
        selectionSource: 'ast-tree',
      },
    })

    expect(context.selection).toMatchObject({
      selectedNodeId: 'dialog_create_user',
      hoveredNodeId: 'form_create_user',
      focusedPanel: 'ast-tree',
      selectionSource: 'ast-tree',
    })
    expect(context.selection?.childNodeIds).toContain('form_create_user')
  })

  it('creates data, error, recent change and budget context', () => {
    const document = createCrudDocument()
    const context = resolveAgentContext({
      document,
      tools: [{
        name: 'node.update',
        version: 1,
        kind: 'design',
        description: 'Update node props',
        inputSchema: {
          safeParse: () => ({ success: true, data: {} }),
        },
        requiredCapabilities: ['node.update'],
        requiresConfirmation: true,
      }],
      diagnostics: [{
        code: 'TEST_WARNING',
        severity: 'warning',
        message: 'A test warning',
      }],
      recentChanges: [{
        id: 'tx_1',
        reason: 'Update node',
        source: 'user',
        revision: 1,
        changedNodeIds: ['table_users'],
        operations: [{
          op: 'node.props.update',
          nodeId: 'table_users',
          changes: { queryId: 'query_users' },
        }],
      }],
      conversationSummary: 'User is editing CRUD table.',
      messageCount: 3,
      budget: {
        maxNodes: 2,
      },
    })

    expect(context.budget.truncated.nodes).toBe(true)
    expect(context.capability.capabilities[0]?.id).toBe('node.update')
    expect(context.data.queries.some((query) => query.id === 'query_users')).toBe(true)
    expect(context.data.fields.some((field) => field.nodeId === 'field_user_name')).toBe(true)
    expect(context.errors.warningCount).toBe(1)
    expect(context.recentChanges.changedNodeIds).toEqual(['table_users'])
    expect(context.conversation.persisted).toBe(true)
    expect(context.diffPreview.requiresConfirmation).toBe(true)
    expect(context.plan.stages.map((stage) => stage.name)).toEqual([
      'plan',
      'execute',
      'verify',
    ])
  })
})
