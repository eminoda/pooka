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
