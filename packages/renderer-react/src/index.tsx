import type {
  ASTNode,
  ButtonNodeProps,
  DataTableNodeProps,
  DialogNodeProps,
  FieldNodeProps,
  FormNodeProps,
  GridNodeProps,
  HeadingNodeProps,
  PageDocument,
  PageNodeProps,
  SectionNodeProps,
  StackNodeProps,
  TableColumnNodeProps,
  TextNodeProps,
  UIEvent,
} from '@pooka/protocol'
import {
  createBuiltinRuntimeActionRegistry,
  RuntimeActionRunner,
  RuntimeStore,
} from '@pooka/runtime-core'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table'
import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react'

const demoRows = [
  { id: '1', name: 'Ada Lovelace', email: 'ada@example.com' },
  { id: '2', name: '林徽因', email: 'lin@example.com' },
  { id: '3', name: 'Grace Hopper', email: 'grace@example.com' },
  { id: '4', name: 'Donald Knuth', email: 'knuth@example.com' },
  { id: '5', name: 'Margaret Hamilton', email: 'hamilton@example.com' },
  { id: '6', name: 'Alan Turing', email: 'turing@example.com' },
  { id: '7', name: 'Barbara Liskov', email: 'liskov@example.com' },
  { id: '8', name: 'Edsger Dijkstra', email: 'dijkstra@example.com' },
  { id: '9', name: '姚期智', email: 'yao@example.com' },
  { id: '10', name: 'Frances Allen', email: 'allen@example.com' },
  { id: '11', name: 'John McCarthy', email: 'mccarthy@example.com' },
  { id: '12', name: 'Radia Perlman', email: 'perlman@example.com' },
]

interface RuntimeContextValue {
  document: PageDocument
  runtimeId: string
  state: ReturnType<RuntimeStore['getSnapshot']>
  emit(type: string, sourceNodeId: string, payload?: unknown): Promise<void>
}

const RuntimeContext = createContext<RuntimeContextValue | undefined>(undefined)

export function PageRenderer({ document }: { document: PageDocument }) {
  const [queryClient] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={queryClient}>
      <RuntimeDocument document={document} />
    </QueryClientProvider>
  )
}

function RuntimeDocument({ document }: { document: PageDocument }) {
  const queryClient = useQueryClient()
  const [store] = useState(() => new RuntimeStore())
  const [runtimeId] = useState(() => crypto.randomUUID())
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  )
  const [runner] = useState(
    () =>
      new RuntimeActionRunner(store, createBuiltinRuntimeActionRegistry(), {
        request: async ({ method, url, body }) => {
          const response = await fetch(url, {
            method,
            headers: { 'content-type': 'application/json' },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          })
          if (!response.ok) throw new Error(`Request failed: ${response.status}`)
          return response.json()
        },
        invalidateQuery: async (queryId) => {
          await queryClient.invalidateQueries({ queryKey: [queryId] })
        },
        readQuery: (queryId) => queryClient.getQueryData([queryId]),
      }),
  )

  async function runActionChain(actionIds: string[], event: UIEvent) {
    for (const actionId of actionIds) {
      const action = document.actions.find((item) => item.id === actionId)
      if (!action) continue
      const result = await runner.run(action, event)
      if (result.status === 'failed') {
        if (action.onError) await runActionChain(action.onError, event)
        break
      }
      if (action.onSuccess) await runActionChain(action.onSuccess, event)
    }
  }

  async function emit(
    type: string,
    sourceNodeId: string,
    payload: unknown = {},
  ) {
    const event: UIEvent = {
      id: crypto.randomUUID(),
      type,
      sourceNodeId,
      runtimeId,
      payload,
      occurredAt: new Date().toISOString(),
    }
    const bindings = document.eventBindings.filter(
      (binding) =>
        binding.sourceNodeId === sourceNodeId && binding.event === type,
    )
    for (const binding of bindings) {
      await runActionChain(binding.actions, event)
    }
  }

  return (
    <RuntimeContext.Provider value={{ document, runtimeId, state, emit }}>
      <NodeRenderer node={document.root} />
      <FeedbackMessages />
    </RuntimeContext.Provider>
  )
}

function useRuntime() {
  const runtime = useContext(RuntimeContext)
  if (!runtime) throw new Error('PageRenderer runtime is missing')
  return runtime
}

function FeedbackMessages() {
  const { state } = useRuntime()
  if (state.transient.messages.length === 0) return null
  return (
    <div className="fixed bottom-4 right-4 z-60 grid gap-2">
      {state.transient.messages.slice(-3).map((message) => (
        <div
          className="rounded-lg border border-border bg-surface px-4 py-3 text-sm shadow-lg"
          key={message.id}
        >
          {message.text}
        </div>
      ))}
    </div>
  )
}

function NodeRenderer({ node }: { node: ASTNode }) {
  switch (node.type) {
    case 'page':
      return <PageNode node={node as unknown as ASTNode<PageNodeProps>} />
    case 'data-table':
      return <DataTableNode node={node as unknown as ASTNode<DataTableNodeProps>} />
    case 'stack':
      return <StackNode node={node as unknown as ASTNode<StackNodeProps>} />
    case 'grid':
      return <GridNode node={node as unknown as ASTNode<GridNodeProps>} />
    case 'section':
      return <SectionNode node={node as unknown as ASTNode<SectionNodeProps>} />
    case 'heading':
      return <HeadingNode node={node as unknown as ASTNode<HeadingNodeProps>} />
    case 'text':
      return <TextNode node={node as unknown as ASTNode<TextNodeProps>} />
    case 'button':
      return <ButtonNode node={node as unknown as ASTNode<ButtonNodeProps>} />
    case 'form':
      return <FormNode node={node as unknown as ASTNode<FormNodeProps>} />
    case 'field':
      return <FieldNode node={node as unknown as ASTNode<FieldNodeProps>} />
    case 'dialog':
      return <DialogNode node={node as unknown as ASTNode<DialogNodeProps>} />
    default:
      return (
        <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          Unsupported node: {node.type}
        </div>
      )
  }
}

function PageNode({ node }: { node: ASTNode<PageNodeProps> }) {
  return (
    <div>
      <div className="mb-5">
        <h2 className="m-0 text-xl font-bold">{node.props.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          由 PageDocument 驱动的 React Renderer
        </p>
      </div>
      <div className="grid gap-4">
        {node.children?.map((child) => (
          <NodeRenderer key={child.id} node={child} />
        ))}
      </div>
    </div>
  )
}

const gapClasses = {
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
} as const

function StackNode({ node }: { node: ASTNode<StackNodeProps> }) {
  return (
    <div className={`flex flex-col ${gapClasses[node.props.gap]}`}>
      {node.children?.map((child) => (
        <NodeRenderer key={child.id} node={child} />
      ))}
    </div>
  )
}

function GridNode({ node }: { node: ASTNode<GridNodeProps> }) {
  const columnClasses = {
    1: 'md:grid-cols-1',
    2: 'md:grid-cols-2',
    3: 'md:grid-cols-3',
    4: 'md:grid-cols-4',
  } as const

  return (
    <div className={`grid grid-cols-1 ${columnClasses[node.props.columns]} ${gapClasses[node.props.gap]}`}>
      {node.children?.map((child) => (
        <NodeRenderer key={child.id} node={child} />
      ))}
    </div>
  )
}

function SectionNode({ node }: { node: ASTNode<SectionNodeProps> }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-4">
      {node.props.title || node.props.description ? (
        <header className="mb-4">
          {node.props.title ? (
            <h3 className="m-0 text-base font-semibold">{node.props.title}</h3>
          ) : null}
          {node.props.description ? (
            <p className="mb-0 mt-1 text-sm text-muted-foreground">
              {node.props.description}
            </p>
          ) : null}
        </header>
      ) : null}
      <div className="grid gap-4">
        {node.children?.map((child) => (
          <NodeRenderer key={child.id} node={child} />
        ))}
      </div>
    </section>
  )
}

function HeadingNode({ node }: { node: ASTNode<HeadingNodeProps> }) {
  if (node.props.level === 1) {
    return <h1 className="m-0 text-2xl font-bold">{node.props.text}</h1>
  }
  if (node.props.level === 2) {
    return <h2 className="m-0 text-xl font-bold">{node.props.text}</h2>
  }
  return <h3 className="m-0 text-base font-semibold">{node.props.text}</h3>
}

function TextNode({ node }: { node: ASTNode<TextNodeProps> }) {
  return (
    <p
      className={
        node.props.tone === 'muted'
          ? 'm-0 text-sm text-muted-foreground'
          : 'm-0 text-sm'
      }
    >
      {node.props.text}
    </p>
  )
}

function ButtonNode({ node }: { node: ASTNode<ButtonNodeProps> }) {
  const { emit } = useRuntime()
  const toneClasses = {
    primary: 'bg-primary text-primary-foreground',
    secondary: 'border border-border bg-surface',
    destructive: 'bg-destructive text-white',
  } as const

  return (
    <button
      className={`rounded-lg px-3 py-2 text-sm font-medium ${toneClasses[node.props.tone]}`}
      data-action-id={node.props.actionId}
      onClick={() => emit('button.click', node.id, {})}
      type="button"
    >
      {node.props.label}
    </button>
  )
}

function FormNode({ node }: { node: ASTNode<FormNodeProps> }) {
  const { emit, state } = useRuntime()
  const submitting = state.forms[node.id]?.submitting ?? false

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values: Record<string, unknown> = Object.fromEntries(data)
    for (const checkbox of event.currentTarget.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    )) {
      values[checkbox.name] = checkbox.checked
    }
    await emit('form.submit', node.id, { values })
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      {node.children?.map((child) => (
        <NodeRenderer key={child.id} node={child} />
      ))}
      <div className="flex justify-end">
        <button
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          disabled={submitting}
          type="submit"
        >
          {submitting ? '提交中...' : node.props.submitLabel}
        </button>
      </div>
    </form>
  )
}

function FieldNode({ node }: { node: ASTNode<FieldNodeProps> }) {
  const inputClass =
    'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm'
  const common = {
    id: node.id,
    name: node.props.name,
    required: node.props.required,
  }

  let control
  switch (node.props.valueType) {
    case 'textarea':
      control = (
        <textarea
          {...common}
          className={inputClass}
          placeholder={node.props.placeholder}
          rows={3}
        />
      )
      break
    case 'select':
      control = (
        <select {...common} className={inputClass}>
          {(node.props.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )
      break
    case 'boolean':
      control = (
        <input
          id={node.id}
          name={node.props.name}
          type="checkbox"
          value="true"
        />
      )
      break
    default:
      control = (
        <input
          {...common}
          className={inputClass}
          placeholder={node.props.placeholder}
          type={
            node.props.valueType === 'number'
              ? 'number'
              : node.props.valueType === 'datetime'
                ? 'datetime-local'
                : node.props.valueType
          }
        />
      )
  }

  return (
    <label className="grid gap-1.5 text-sm" htmlFor={node.id}>
      <span className="font-medium">
        {node.props.label}
        {node.props.required ? ' *' : null}
      </span>
      {control}
    </label>
  )
}

function DialogNode({ node }: { node: ASTNode<DialogNodeProps> }) {
  const { emit, state } = useRuntime()
  const open = state.ui.dialogs[node.id] ?? false
  return (
    <div>
      <button
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        onClick={() => emit('dialog.openRequest', node.id, {})}
        type="button"
      >
        {node.props.triggerLabel}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-surface shadow-xl">
            <header className="flex items-start justify-between border-b border-border px-5 py-4">
              <div>
                <h3 className="m-0 text-lg font-semibold">{node.props.title}</h3>
                {node.props.description ? (
                  <p className="mb-0 mt-1 text-sm text-muted-foreground">
                    {node.props.description}
                  </p>
                ) : null}
              </div>
              <button
                aria-label="关闭"
                className="text-xl text-muted-foreground"
                onClick={() => emit('dialog.closeRequest', node.id, {})}
                type="button"
              >
                ×
              </button>
            </header>
            <div className="p-5">
              {node.children?.map((child) => (
                <NodeRenderer key={child.id} node={child} />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function DataTableNode({ node }: { node: ASTNode<DataTableNodeProps> }) {
  const { document, emit } = useRuntime()
  const paginationFeature = node.features?.find(
    (feature) => feature.type === 'table.pagination',
  )
  const sortingFeature = node.features?.find(
    (feature) => feature.type === 'table.sorting',
  )
  const filterFeature = node.features?.find(
    (feature) => feature.type === 'table.filter',
  )
  const rowActionsFeature = node.features?.find(
    (feature) => feature.type === 'table.rowActions',
  )
  const defaultPageSize =
    typeof paginationFeature?.config.defaultPageSize === 'number'
      ? paginationFeature.config.defaultPageSize
      : 10
  const pageSizeOptions = Array.isArray(
    paginationFeature?.config.pageSizeOptions,
  )
    ? paginationFeature.config.pageSizeOptions.filter(
        (value): value is number => typeof value === 'number',
      )
    : [10, 20, 50]
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaultPageSize,
  })
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const dataBinding = document.bindings.find(
    (binding) =>
      binding.target.nodeId === node.id &&
      binding.target.prop === 'data' &&
      binding.source.kind === 'query',
  )
  const queryId =
    dataBinding?.source.kind === 'query'
      ? dataBinding.source.queryId
      : node.props.queryId
  const queryDefinition = document.queries.find(
    (query) => query.id === queryId,
  )
  const dataSource = document.dataSources.find(
    (source) => source.id === queryDefinition?.dataSourceId,
  )
  const queryResult = useQuery({
    queryKey: [queryId],
    queryFn: async () => {
      if (!queryDefinition) return []
      const response = await fetch(
        `${dataSource?.config.baseUrl ?? ''}${queryDefinition.path}`,
      )
      if (!response.ok) throw new Error(`Query failed: ${response.status}`)
      return response.json() as Promise<Array<Record<string, string>>>
    },
  })
  const columns: ColumnDef<Record<string, string>>[] = (node.children ?? [])
    .filter((child) => child.type === 'table-column')
    .map((child) => {
      const props = child.props as unknown as TableColumnNodeProps
      return {
        id: child.id,
        accessorKey: props.field,
        header: props.title,
        cell: ({ getValue }) => String(getValue() ?? '—'),
      }
    })

  if (rowActionsFeature) {
    const actions = Array.isArray(rowActionsFeature.config.actions)
      ? rowActionsFeature.config.actions.filter(
          (action): action is { id: string; label: string; tone?: string } =>
            typeof action === 'object' &&
            action !== null &&
            typeof action.id === 'string' &&
            typeof action.label === 'string',
        )
      : []
    columns.push({
      id: '__actions',
      header: '操作',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex gap-2">
          {actions.map((action) => (
            <button
              className={
                action.tone === 'destructive'
                  ? 'text-xs font-medium text-destructive'
                  : 'text-xs font-medium text-primary'
              }
              key={action.id}
              onClick={() =>
                emit('table.rowAction', node.id, {
                  actionId: action.id,
                  row: row.original,
                })
              }
              type="button"
            >
              {action.label}
            </button>
          ))}
        </div>
      ),
    })
  }

  const table = useReactTable({
    data: queryResult.data ?? demoRows,
    columns,
    state: { pagination, sorting, globalFilter },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    ...(filterFeature
      ? { getFilteredRowModel: getFilteredRowModel() }
      : {}),
    ...(sortingFeature
      ? { getSortedRowModel: getSortedRowModel() }
      : {}),
  })

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="flex flex-col gap-3 border-b border-border bg-muted/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold">DataTable</div>
          <div className="text-xs text-muted-foreground">
            {node.children?.length ?? 0} columns · query {node.props.queryId}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {filterFeature ? (
            <input
              className="w-48 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
              onChange={(event) => setGlobalFilter(event.target.value)}
              placeholder={
                typeof filterFeature.config.placeholder === 'string'
                  ? filterFeature.config.placeholder
                  : '搜索...'
              }
              value={globalFilter}
            />
          ) : null}
          {paginationFeature ? (
            <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
              pagination
            </span>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto">
        {queryResult.isLoading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            加载中...
          </div>
        ) : null}
        {queryResult.isError ? (
          <div className="p-6 text-center text-sm text-destructive">
            数据加载失败
          </div>
        ) : null}
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th className="border-b border-border px-4 py-3 font-medium" key={header.id}>
                    <button
                      className="inline-flex items-center gap-1 disabled:cursor-default"
                      disabled={!sortingFeature || !header.column.getCanSort()}
                      onClick={header.column.getToggleSortingHandler()}
                      type="button"
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() === 'asc' ? '↑' : null}
                      {header.column.getIsSorted() === 'desc' ? '↓' : null}
                    </button>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr className="hover:bg-muted/30" key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td className="border-b border-border px-4 py-3 last:border-b-0" key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paginationFeature ? (
        <div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="text-muted-foreground">
            第 {table.getState().pagination.pageIndex + 1} /{' '}
            {table.getPageCount()} 页
          </span>
          <div className="flex items-center gap-2">
            <label className="text-muted-foreground" htmlFor={`${node.id}-page-size`}>
              每页
            </label>
            <select
              className="rounded-md border border-border bg-surface px-2 py-1"
              id={`${node.id}-page-size`}
              onChange={(event) => table.setPageSize(Number(event.target.value))}
              value={table.getState().pagination.pageSize}
            >
              {pageSizeOptions.map((pageSize) => (
                <option key={pageSize} value={pageSize}>
                  {pageSize}
                </option>
              ))}
            </select>
            <button
              className="rounded-md border border-border bg-surface px-2 py-1 disabled:opacity-40"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              type="button"
            >
              上一页
            </button>
            <button
              className="rounded-md border border-border bg-surface px-2 py-1 disabled:opacity-40"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              type="button"
            >
              下一页
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
