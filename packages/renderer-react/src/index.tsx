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
import { Badge } from '@pooka/ui/components/badge'
import { Button } from '@pooka/ui/components/button'
import { Card } from '@pooka/ui/components/card'
import { Checkbox } from '@pooka/ui/components/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@pooka/ui/components/dialog'
import { Input } from '@pooka/ui/components/input'
import { Label } from '@pooka/ui/components/label'
import { NativeSelect } from '@pooka/ui/components/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@pooka/ui/components/table'
import { Textarea } from '@pooka/ui/components/textarea'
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
  setFormValue(formId: string, name: string, value: unknown): void
}

const RuntimeContext = createContext<RuntimeContextValue | undefined>(undefined)
const FormContext = createContext<{
  formId: string
  values: Record<string, unknown>
} | undefined>(undefined)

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

  function setFormValue(formId: string, name: string, value: unknown) {
    const currentValues = store.getSnapshot().forms[formId]?.values ?? {}
    store.mutate({
      type: 'form.setValues',
      formId,
      values: {
        ...currentValues,
        [name]: value,
      },
    })
  }

  return (
    <RuntimeContext.Provider value={{ document, runtimeId, state, emit, setFormValue }}>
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

  return (
    <Button
      data-action-id={node.props.actionId}
      onClick={() => emit('button.click', node.id, {})}
      variant={
        node.props.tone === 'primary'
          ? 'default'
          : node.props.tone === 'destructive'
            ? 'destructive'
            : 'secondary'
      }
    >
      {node.props.label}
    </Button>
  )
}

function FormNode({ node }: { node: ASTNode<FormNodeProps> }) {
  const { emit, state } = useRuntime()
  const submitting = state.forms[node.id]?.submitting ?? false
  const values = state.forms[node.id]?.values ?? {}

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await emit('form.submit', node.id, { values })
  }

  return (
    <FormContext.Provider value={{ formId: node.id, values }}>
      <form className="grid gap-4" onSubmit={handleSubmit}>
      {node.children?.map((child) => (
        <NodeRenderer key={child.id} node={child} />
      ))}
      <div className="flex justify-end">
        <Button disabled={submitting} type="submit">
          {submitting ? '提交中...' : node.props.submitLabel}
        </Button>
      </div>
      </form>
    </FormContext.Provider>
  )
}

function FieldNode({ node }: { node: ASTNode<FieldNodeProps> }) {
  const runtime = useRuntime()
  const form = useContext(FormContext)
  const common = {
    id: node.id,
    name: node.props.name,
    required: node.props.required,
  }
  const value = form?.values[node.props.name]

  function updateValue(nextValue: unknown) {
    if (!form) return
    runtime.setFormValue(form.formId, node.props.name, nextValue)
  }

  let control
  switch (node.props.valueType) {
    case 'textarea':
      control = (
        <Textarea
          {...common}
          onChange={(event) => updateValue(event.target.value)}
          placeholder={node.props.placeholder}
          rows={3}
          value={typeof value === 'string' ? value : value == null ? '' : String(value)}
        />
      )
      break
    case 'select':
      control = (
        <NativeSelect
          {...common}
          onChange={(event) => updateValue(event.target.value)}
          value={typeof value === 'string' ? value : value == null ? '' : String(value)}
        >
          {(node.props.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      )
      break
    case 'boolean':
      control = (
        <div className="flex items-center gap-2">
          <Checkbox
            checked={Boolean(value)}
            id={node.id}
            onCheckedChange={(checked) => updateValue(Boolean(checked))}
          />
          <input
            name={node.props.name}
            type="hidden"
            value={Boolean(value) ? 'true' : 'false'}
          />
        </div>
      )
      break
    default:
      control = (
        <Input
          {...common}
          onChange={(event) =>
            updateValue(
              node.props.valueType === 'number'
                ? event.target.value === ''
                  ? ''
                  : Number(event.target.value)
                : event.target.value,
            )}
          placeholder={node.props.placeholder}
          type={
            node.props.valueType === 'number'
              ? 'number'
              : node.props.valueType === 'datetime'
                ? 'datetime-local'
                : node.props.valueType
          }
          value={
            typeof value === 'number'
              ? value
              : typeof value === 'string'
                ? value
                : value == null
                  ? ''
                  : String(value)
          }
        />
      )
  }

  return (
    <Label htmlFor={node.id}>
      <span>
        {node.props.label}
        {node.props.required ? ' *' : null}
      </span>
      {control}
    </Label>
  )
}

function DialogNode({ node }: { node: ASTNode<DialogNodeProps> }) {
  const { emit, state } = useRuntime()
  const open = state.ui.dialogs[node.id] ?? false
  return (
    <div>
      <Button
        onClick={() => emit('dialog.openRequest', node.id, {})}
      >
        {node.props.triggerLabel}
      </Button>
      <Dialog
        onOpenChange={(nextOpen) =>
          emit(nextOpen ? 'dialog.openRequest' : 'dialog.closeRequest', node.id, {})
        }
        open={open}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{node.props.title}</DialogTitle>
            {node.props.description ? (
              <DialogDescription>{node.props.description}</DialogDescription>
            ) : null}
          </DialogHeader>
          {node.children?.map((child) => (
            <NodeRenderer key={child.id} node={child} />
          ))}
        </DialogContent>
      </Dialog>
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
            <Button
              key={action.id}
              onClick={() =>
                emit('table.rowAction', node.id, {
                  actionId: action.id,
                  row: row.original,
                })
              }
              size="sm"
              variant={action.tone === 'destructive' ? 'destructive' : 'ghost'}
            >
              {action.label}
            </Button>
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
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-border bg-muted/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold">DataTable</div>
          <div className="text-xs text-muted-foreground">
            {node.children?.length ?? 0} columns · query {node.props.queryId}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {filterFeature ? (
            <Input
              className="h-8 w-48"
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
            <Badge>pagination</Badge>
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
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    <Button
                      className="h-auto p-0"
                      disabled={!sortingFeature || !header.column.getCanSort()}
                      onClick={header.column.getToggleSortingHandler()}
                      variant="ghost"
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() === 'asc' ? '↑' : null}
                      {header.column.getIsSorted() === 'desc' ? '↓' : null}
                    </Button>
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {paginationFeature ? (
        <div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="text-muted-foreground">
            第 {table.getState().pagination.pageIndex + 1} /{' '}
            {table.getPageCount()} 页
          </span>
          <div className="flex items-center gap-2">
            <Label className="text-muted-foreground" htmlFor={`${node.id}-page-size`}>
              每页
            </Label>
            <NativeSelect
              className="h-8"
              id={`${node.id}-page-size`}
              onChange={(event) => table.setPageSize(Number(event.target.value))}
              value={table.getState().pagination.pageSize}
            >
              {pageSizeOptions.map((pageSize) => (
                <option key={pageSize} value={pageSize}>
                  {pageSize}
                </option>
              ))}
            </NativeSelect>
            <Button
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              size="sm"
              variant="secondary"
            >
              上一页
            </Button>
            <Button
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              size="sm"
              variant="secondary"
            >
              下一页
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  )
}
