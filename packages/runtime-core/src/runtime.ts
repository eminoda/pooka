import type {
  BindingDefinition,
  RuntimeActionDefinition,
  RuntimeMutation,
  RuntimeState,
  UIEvent,
  ValueExpression,
} from '@pooka/protocol'

export function createRuntimeState(): RuntimeState {
  return {
    ui: { dialogs: {} },
    forms: {},
    selections: {},
    transient: { messages: [] },
  }
}

export class RuntimeStore {
  private listeners = new Set<() => void>()

  constructor(private state: RuntimeState = createRuntimeState()) {}

  getSnapshot = (): RuntimeState => this.state

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  mutate(mutation: RuntimeMutation): void {
    const next = structuredClone(this.state)
    switch (mutation.type) {
      case 'dialog.setOpen':
        next.ui.dialogs[mutation.dialogId] = mutation.open
        break
      case 'form.setValues':
        {
          const form = next.forms[mutation.formId] ?? {
            values: {},
            errors: {},
            submitting: false,
          }
          form.values = mutation.values
          next.forms[mutation.formId] = form
        }
        break
      case 'form.setSubmitting':
        {
          const form = next.forms[mutation.formId] ?? {
            values: {},
            errors: {},
            submitting: false,
          }
          form.submitting = mutation.submitting
          next.forms[mutation.formId] = form
        }
        break
      case 'selection.replace':
        next.selections[mutation.nodeId] = {
          entityIds: mutation.entityIds,
        }
        break
      case 'feedback.push':
        next.transient.messages.push(mutation.message)
        break
    }
    this.state = next
    for (const listener of this.listeners) listener()
  }
}

export type RuntimeActionHandler = (
  action: RuntimeActionDefinition,
  event: UIEvent | undefined,
  store: RuntimeStore,
  services: RuntimeServices,
) => Promise<unknown> | unknown

export interface RuntimeServices {
  request(input: {
    method: string
    url: string
    body?: unknown
  }): Promise<unknown>
  invalidateQuery(queryId: string): Promise<void> | void
  readQuery(queryId: string): unknown
  navigate?(to: string): Promise<void> | void
  context?: Record<string, unknown>
}

export class RuntimeActionRegistry {
  private handlers = new Map<string, RuntimeActionHandler>()

  register(type: string, handler: RuntimeActionHandler): void {
    if (this.handlers.has(type)) {
      throw new Error(`Runtime action already registered: ${type}`)
    }
    this.handlers.set(type, handler)
  }

  resolve(type: string): RuntimeActionHandler | undefined {
    return this.handlers.get(type)
  }
}

export class RuntimeActionRunner {
  constructor(
    private readonly store: RuntimeStore,
    private readonly registry: RuntimeActionRegistry,
    private readonly services: RuntimeServices,
  ) {}

  async run(action: RuntimeActionDefinition, event?: UIEvent) {
    const handler = this.registry.resolve(action.type)
    if (!handler) {
      return {
        status: 'failed' as const,
        error: `Runtime action not found: ${action.type}`,
      }
    }
    try {
      const resolvedAction = {
        ...action,
        input: resolveActionInput(
          action.input ?? {},
          event,
          this.store.getSnapshot(),
          this.services,
        ),
      }
      const output = await handler(
        resolvedAction,
        event,
        this.store,
        this.services,
      )
      return { status: 'success' as const, output }
    } catch (error) {
      return {
        status: 'failed' as const,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }
}

export function createBuiltinRuntimeActionRegistry() {
  const registry = new RuntimeActionRegistry()
  registry.register('runtime.dialog.open', (action, event, store) => {
    if (!matchesActionIdFilter(action.input?.whenActionId, event)) return
    const dialogId = String(action.input?.dialogId ?? '')
    store.mutate({ type: 'dialog.setOpen', dialogId, open: true })
  })
  registry.register('runtime.dialog.close', (action, event, store) => {
    if (!matchesActionIdFilter(action.input?.whenActionId, event)) return
    const dialogId = String(action.input?.dialogId ?? '')
    store.mutate({ type: 'dialog.setOpen', dialogId, open: false })
  })
  registry.register('runtime.form.setValues', (action, event, store) => {
    if (!matchesActionIdFilter(action.input?.whenActionId, event)) return
    const formId = String(action.input?.formId ?? event?.sourceNodeId ?? '')
    const payload =
      typeof event?.payload === 'object' && event.payload !== null
        ? (event.payload as Record<string, unknown>)
        : {}
    const values =
      typeof payload.values === 'object' && payload.values !== null
        ? (payload.values as Record<string, unknown>)
        : typeof payload.row === 'object' && payload.row !== null
          ? (payload.row as Record<string, unknown>)
        : payload
    store.mutate({ type: 'form.setValues', formId, values })
  })
  registry.register('runtime.form.setSubmitting', (action, _event, store) => {
    store.mutate({
      type: 'form.setSubmitting',
      formId: String(action.input?.formId ?? ''),
      submitting: Boolean(action.input?.submitting),
    })
  })
  registry.register('data.command', async (action, _event, _store, services) => {
    return services.request({
      method: String(action.input?.method ?? 'POST'),
      url: String(action.input?.url ?? ''),
      body: action.input?.body,
    })
  })
  registry.register('data.invalidate', async (action, _event, _store, services) => {
    await services.invalidateQuery(String(action.input?.queryId ?? ''))
  })
  registry.register('feedback.toast', (action, _event, store) => {
    if (!matchesActionIdFilter(action.input?.whenActionId, _event)) return
    const text = String(action.input?.text ?? '')
    store.mutate({
      type: 'feedback.push',
      message: {
        id: crypto.randomUUID(),
        tone: String(action.input?.tone ?? 'success'),
        text,
      },
    })
  })
  registry.register('runtime.navigate', (action, event, _store, services) => {
    if (!matchesActionIdFilter(action.input?.whenActionId, event)) return
    const payload =
      typeof event?.payload === 'object' && event.payload !== null
        ? (event.payload as Record<string, unknown>)
        : undefined
    const rowId = payload?.row && typeof payload.row === 'object'
      ? (payload.row as Record<string, unknown>).id
      : undefined
    const template = String(action.input?.to ?? '')
    const to = template.includes('{id}')
      ? template.replace('{id}', encodeURIComponent(String(rowId ?? '')))
      : template
    if (!to) return
    if (services.navigate) {
      return services.navigate(to)
    }
    if (
      typeof window !== 'undefined' &&
      window.location &&
      typeof window.location.assign === 'function'
    ) {
      window.location.assign(to)
    }
  })
  return registry
}

export function resolveValueExpression(
  expression: ValueExpression,
  event: UIEvent | undefined,
  state: RuntimeState,
  services: RuntimeServices,
): unknown {
  switch (expression.kind) {
    case 'literal':
      return expression.value
    case 'event':
      return readPath(event?.payload, expression.path)
    case 'state':
      return readPath(state, expression.path)
    case 'query':
      return readPath(services.readQuery(expression.queryId), expression.path ?? [])
    case 'context':
      return services.context?.[expression.key]
  }
}

export function resolveBindings(
  bindings: BindingDefinition[],
  nodeId: string,
  event: UIEvent | undefined,
  state: RuntimeState,
  services: RuntimeServices,
): Record<string, unknown> {
  return Object.fromEntries(
    bindings
      .filter((binding) => binding.target.nodeId === nodeId)
      .map((binding) => [
        binding.target.prop,
        resolveValueExpression(binding.source, event, state, services),
      ]),
  )
}

function resolveActionInput(
  input: Record<string, unknown>,
  event: UIEvent | undefined,
  state: RuntimeState,
  services: RuntimeServices,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      isValueExpression(value)
        ? resolveValueExpression(value, event, state, services)
        : value,
    ]),
  )
}

function isValueExpression(value: unknown): value is ValueExpression {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    typeof value.kind === 'string'
  )
}

function readPath(value: unknown, path: string[]): unknown {
  return path.reduce<unknown>((current, key) => {
    if (typeof current !== 'object' || current === null) return undefined
    return (current as Record<string, unknown>)[key]
  }, value)
}

function matchesActionIdFilter(
  expected: unknown,
  event: UIEvent | undefined,
): boolean {
  if (expected === undefined) return true
  const payload =
    typeof event?.payload === 'object' && event.payload !== null
      ? (event.payload as Record<string, unknown>)
      : undefined
  const actionId = payload?.actionId
  if (typeof expected === 'string') return actionId === expected
  if (Array.isArray(expected)) {
    return expected.includes(actionId)
  }
  return false
}
