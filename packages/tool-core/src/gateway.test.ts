import {
  createBuiltinCapabilityRegistry,
  createBuiltinPolicyRegistry,
} from '@pooka/capability-core'
import { createCrudDocument, findNode } from '@pooka/document-core'
import { describe, expect, it } from 'vitest'
import { createBuiltinToolRegistry } from './builtin-tools'
import { ToolGateway } from './gateway'

describe('ToolGateway', () => {
  it('validates, authorizes and executes a document tool', async () => {
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )
    const result = await gateway.execute(
      {
        id: 'call_add_phone',
        tool: 'table.addColumn',
        args: {
          tableId: 'table_users',
          id: 'column_phone',
          field: 'phone',
          title: '手机号',
          valueType: 'text',
        },
      },
      { document: createCrudDocument() },
    )

    expect(result.ok).toBe(true)
    expect(
      findNode(result.data?.document?.root ?? createCrudDocument().root, 'column_phone')
        ?.node.type,
    ).toBe('table-column')
  })

  it('returns structured input errors', async () => {
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )
    const result = await gateway.execute(
      {
        id: 'call_invalid',
        tool: 'table.addColumn',
        args: { tableId: 'table_users' },
      },
      { document: createCrudDocument() },
    )
    expect(result.ok).toBe(false)
    expect(result.error?.code).toBe('TOOL_INPUT_INVALID')
  })

  it('executes ContextQuery tools without mutation', async () => {
    const document = createCrudDocument()
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )
    const result = await gateway.execute(
      { id: 'call_describe', tool: 'page.describe', args: {} },
      { document },
    )
    expect(result.ok).toBe(true)
    expect(result.data?.output).toMatchObject({
      documentId: document.documentId,
      revision: 0,
    })
  })

  it('executes dialog tools through the runtime boundary', async () => {
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )
    const actions: string[] = []
    const result = await gateway.execute(
      {
        id: 'call_open_dialog',
        tool: 'dialog.open',
        args: { dialogId: 'dialog_create_user' },
      },
      {
        runRuntimeAction: async (action) => {
          actions.push(action.type)
          return { status: 'success' }
        },
      },
    )
    expect(result.ok).toBe(true)
    expect(actions).toEqual(['runtime.dialog.open'])
  })

  it('requires explicit confirmation for destructive tools', async () => {
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )
    const pending = await gateway.execute(
      {
        id: 'call_remove_column',
        tool: 'table.removeColumn',
        args: { columnId: 'column_email' },
      },
      { document: createCrudDocument() },
    )
    expect(pending.error?.code).toBe('TOOL_CONFIRMATION_REQUIRED')

    const confirmed = await gateway.execute(
      {
        id: 'call_remove_column_confirmed',
        tool: 'table.removeColumn',
        args: { columnId: 'column_email' },
      },
      { document: createCrudDocument(), confirmed: true },
    )
    expect(confirmed.ok).toBe(true)
  })
})
