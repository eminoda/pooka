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

  it('supports generic node design tools', async () => {
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )
    const result = await gateway.execute(
      {
        id: 'call_add_button',
        tool: 'node.add',
        args: {
          parentId: 'section_users',
          node: {
            id: 'button_export',
            type: 'button',
            version: 1,
            props: {
              label: 'Export',
              tone: 'secondary',
            },
          },
        },
      },
      { document: createCrudDocument() },
    )

    expect(result.ok).toBe(true)
    expect(findNode(result.data?.document?.root ?? createCrudDocument().root, 'button_export')?.node.type).toBe('button')
  })

  it('supports document-level action and event binding tools', async () => {
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )

    const addAction = await gateway.execute(
      {
        id: 'call_add_action',
        tool: 'action.add',
        args: {
          action: {
            id: 'action_open_existing_dialog',
            type: 'runtime.dialog.open',
            version: 1,
            input: { dialogId: 'dialog_create_user' },
          },
        },
      },
      { document: createCrudDocument() },
    )

    expect(addAction.ok).toBe(true)
    const withAction = addAction.data?.document ?? createCrudDocument()

    const addBinding = await gateway.execute(
      {
        id: 'call_add_binding',
        tool: 'eventBinding.add',
        args: {
          eventBinding: {
            id: 'event_open_from_table',
            sourceNodeId: 'table_users',
            event: 'table.rowAction',
            actions: ['action_open_existing_dialog'],
          },
        },
      },
      { document: withAction },
    )

    expect(addBinding.ok).toBe(true)
    expect(addBinding.data?.document?.eventBindings.some((binding) => binding.id === 'event_open_from_table')).toBe(true)
  })

  it('creates standard page templates beyond CRUD', async () => {
    const gateway = new ToolGateway(
      createBuiltinToolRegistry(),
      createBuiltinCapabilityRegistry(),
      createBuiltinPolicyRegistry(),
    )

    const result = await gateway.execute(
      {
        id: 'call_create_detail',
        tool: 'page.createDetail',
        args: { title: 'Customer Detail' },
      },
      { confirmed: true },
    )

    expect(result.ok).toBe(true)
    expect(result.data?.document?.root.props.title).toBe('Customer Detail')
    expect(result.data?.document?.root.children?.some((node) => node.type === 'grid')).toBe(true)
  })
})
