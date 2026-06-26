import { describe, expect, it } from 'vitest'
import {
  createBuiltinRuntimeActionRegistry,
  resolveBindings,
  RuntimeActionRunner,
  RuntimeStore,
} from './runtime'

describe('runtime core', () => {
  it('applies typed mutations', () => {
    const store = new RuntimeStore()
    store.mutate({ type: 'dialog.setOpen', dialogId: 'dialog_user', open: true })
    expect(store.getSnapshot().ui.dialogs.dialog_user).toBe(true)
  })

  it('runs registered runtime actions', async () => {
    const store = new RuntimeStore()
    const runner = new RuntimeActionRunner(
      store,
      createBuiltinRuntimeActionRegistry(),
      {
        request: async () => undefined,
        invalidateQuery: () => undefined,
        readQuery: () => undefined,
      },
    )
    const result = await runner.run({
      id: 'action_open',
      type: 'runtime.dialog.open',
      version: 1,
      input: { dialogId: 'dialog_user' },
    })
    expect(result.status).toBe('success')
    expect(store.getSnapshot().ui.dialogs.dialog_user).toBe(true)
  })

  it('opens dialog only when row action id matches', async () => {
    const store = new RuntimeStore()
    const runner = new RuntimeActionRunner(
      store,
      createBuiltinRuntimeActionRegistry(),
      {
        request: async () => undefined,
        invalidateQuery: () => undefined,
        readQuery: () => undefined,
      },
    )

    await runner.run(
      {
        id: 'action_open_edit_dialog',
        type: 'runtime.dialog.open',
        version: 1,
        input: {
          dialogId: 'dialog_edit_user',
          whenActionId: 'edit',
        },
      },
      {
        id: 'event_delete_click',
        type: 'table.rowAction',
        sourceNodeId: 'table_users',
        runtimeId: 'runtime_1',
        payload: {
          actionId: 'delete',
          row: { id: '1', name: 'Ada' },
        },
        occurredAt: new Date().toISOString(),
      },
    )

    expect(store.getSnapshot().ui.dialogs.dialog_edit_user).toBeUndefined()

    await runner.run(
      {
        id: 'action_open_edit_dialog',
        type: 'runtime.dialog.open',
        version: 1,
        input: {
          dialogId: 'dialog_edit_user',
          whenActionId: 'edit',
        },
      },
      {
        id: 'event_edit_click',
        type: 'table.rowAction',
        sourceNodeId: 'table_users',
        runtimeId: 'runtime_1',
        payload: {
          actionId: 'edit',
          row: { id: '1', name: 'Ada' },
        },
        occurredAt: new Date().toISOString(),
      },
    )

    expect(store.getSnapshot().ui.dialogs.dialog_edit_user).toBe(true)
  })

  it('fills form values from row payload for edit action', async () => {
    const store = new RuntimeStore()
    const runner = new RuntimeActionRunner(
      store,
      createBuiltinRuntimeActionRegistry(),
      {
        request: async () => undefined,
        invalidateQuery: () => undefined,
        readQuery: () => undefined,
      },
    )

    await runner.run(
      {
        id: 'action_fill_edit_form',
        type: 'runtime.form.setValues',
        version: 1,
        input: {
          formId: 'form_edit_user',
          whenActionId: 'edit',
        },
      },
      {
        id: 'event_edit_click',
        type: 'table.rowAction',
        sourceNodeId: 'table_users',
        runtimeId: 'runtime_1',
        payload: {
          actionId: 'edit',
          row: {
            id: '1',
            name: 'Ada',
            email: 'ada@example.com',
            active: true,
          },
        },
        occurredAt: new Date().toISOString(),
      },
    )

    expect(store.getSnapshot().forms.form_edit_user?.values).toEqual({
      id: '1',
      name: 'Ada',
      email: 'ada@example.com',
      active: true,
    })
  })

  it('resolves event expressions for data commands', async () => {
    const store = new RuntimeStore()
    let receivedBody: unknown
    const runner = new RuntimeActionRunner(
      store,
      createBuiltinRuntimeActionRegistry(),
      {
        request: async (input) => {
          receivedBody = input.body
          return { ok: true }
        },
        invalidateQuery: () => undefined,
        readQuery: () => undefined,
      },
    )

    await runner.run(
      {
        id: 'create_user',
        type: 'data.command',
        version: 1,
        input: {
          method: 'POST',
          url: '/api/users',
          body: { kind: 'event', path: ['values'] },
        },
      },
      {
        id: 'event_submit',
        type: 'form.submit',
        sourceNodeId: 'form_user',
        runtimeId: 'runtime_1',
        payload: { values: { name: 'Ada' } },
        occurredAt: new Date().toISOString(),
      },
    )

    expect(receivedBody).toEqual({ name: 'Ada' })
  })

  it('resolves query bindings for a target node', () => {
    const store = new RuntimeStore()
    const values = resolveBindings(
      [
        {
          id: 'binding_users',
          target: { nodeId: 'table_users', prop: 'data' },
          source: { kind: 'query', queryId: 'query_users' },
        },
      ],
      'table_users',
      undefined,
      store.getSnapshot(),
      {
        request: async () => undefined,
        invalidateQuery: () => undefined,
        readQuery: () => [{ id: '1', name: 'Ada' }],
      },
    )

    expect(values.data).toEqual([{ id: '1', name: 'Ada' }])
  })
})
