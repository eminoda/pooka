"use client"

import type {
  ASTNode,
  ButtonNodeProps,
  CardNodeProps,
  DataTableNodeProps,
  DescriptionsNodeProps,
  DialogNodeProps,
  DrawerNodeProps,
  FieldNodeProps,
  FormNodeProps,
  GridNodeProps,
  HeadingNodeProps,
  PageDocument,
  PageNodeProps,
  SectionNodeProps,
  StackNodeProps,
  StatisticNodeProps,
  TabPanelNodeProps,
  TableColumnNodeProps,
  TabsNodeProps,
  TextNodeProps,
  TreeItem,
  TreeNodeProps,
  TreeTableNodeProps,
  UIEvent,
} from '@pooka/protocol'
import {
  createBuiltinRuntimeActionRegistry,
  RuntimeActionRunner,
  RuntimeStore,
} from '@pooka/runtime-core'
import { Badge } from '@pooka/ui/components/badge'
import { Button } from '@pooka/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@pooka/ui/components/card'
import { Checkbox } from '@pooka/ui/components/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@pooka/ui/components/dialog'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@pooka/ui/components/drawer'
import { Input } from '@pooka/ui/components/input'
import { Label } from '@pooka/ui/components/label'
import { NativeSelect } from '@pooka/ui/components/native-select'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@pooka/ui/components/popover'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@pooka/ui/components/table'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@pooka/ui/components/tabs'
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
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import {
  Fragment,
  createContext,
  useEffect,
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

type DataRow = Record<string, unknown>

interface RuntimeContextValue {
  document: PageDocument
  runtimeId: string
  state: ReturnType<RuntimeStore['getSnapshot']>
  emit(type: string, sourceNodeId: string, payload?: unknown): Promise<void>
  runAction(actionId: string, sourceNodeId: string, payload?: unknown): Promise<void>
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

  async function runAction(
    actionId: string,
    sourceNodeId: string,
    payload: unknown = {},
  ) {
    const event: UIEvent = {
      id: crypto.randomUUID(),
      type: 'runtime.actionRequest',
      sourceNodeId,
      runtimeId,
      payload,
      occurredAt: new Date().toISOString(),
    }
    await runActionChain([actionId], event)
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
    <RuntimeContext.Provider value={{ document, runtimeId, state, emit, runAction, setFormValue }}>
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
  const permission = node.features?.find((feature) => feature.type === 'permission.boundary')
  if (permission?.config.hidden === true) return null

  const rendered = (() => {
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
    case 'card':
      return <CardNode node={node as unknown as ASTNode<CardNodeProps>} />
    case 'statistic':
      return <StatisticNode node={node as unknown as ASTNode<StatisticNodeProps>} />
    case 'descriptions':
      return <DescriptionsNode node={node as unknown as ASTNode<DescriptionsNodeProps>} />
    case 'tree':
      return <TreeNode node={node as unknown as ASTNode<TreeNodeProps>} />
    case 'tree-table':
      return <TreeTableNode node={node as unknown as ASTNode<TreeTableNodeProps>} />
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
    case 'drawer':
      return <DrawerNode node={node as unknown as ASTNode<DrawerNodeProps>} />
    case 'tabs':
      return <TabsNode node={node as unknown as ASTNode<TabsNodeProps>} />
    case 'tab-panel':
      return <TabPanelNode node={node as unknown as ASTNode<TabPanelNodeProps>} />
    default:
      return (
        <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          Unsupported node: {node.type}
        </div>
      )
  }
  })()

  if (permission?.config.disabled !== true) return rendered

  return (
    <div
      {...editorNodeAttrs(node.id)}
      aria-disabled="true"
      className="pointer-events-none opacity-60"
      title={
        typeof permission.config.reason === 'string'
          ? permission.config.reason
          : 'Permission restricted'
      }
    >
      {rendered}
    </div>
  )
}

function editorNodeAttrs(nodeId: string) {
  return {
    'data-pooka-node-id': nodeId,
  }
}

function PageNode({ node }: { node: ASTNode<PageNodeProps> }) {
  return (
    <div {...editorNodeAttrs(node.id)}>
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
    <div
      {...editorNodeAttrs(node.id)}
      className={`flex flex-col ${gapClasses[node.props.gap]}`}
    >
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
    <div
      {...editorNodeAttrs(node.id)}
      className={`grid grid-cols-1 ${columnClasses[node.props.columns]} ${gapClasses[node.props.gap]}`}
    >
      {node.children?.map((child) => (
        <NodeRenderer key={child.id} node={child} />
      ))}
    </div>
  )
}

function SectionNode({ node }: { node: ASTNode<SectionNodeProps> }) {
  return (
    <section
      {...editorNodeAttrs(node.id)}
      className="rounded-xl border border-border bg-surface p-4"
    >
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

function CardNode({ node }: { node: ASTNode<CardNodeProps> }) {
  const hasHeader = Boolean(node.props.title || node.props.description)
  return (
    <Card {...editorNodeAttrs(node.id)}>
      {hasHeader ? (
        <CardHeader>
          {node.props.title ? <CardTitle>{node.props.title}</CardTitle> : null}
          {node.props.description ? (
            <CardDescription>{node.props.description}</CardDescription>
          ) : null}
        </CardHeader>
      ) : null}
      <CardContent className="grid gap-4">
        {node.children?.map((child) => (
          <NodeRenderer key={child.id} node={child} />
        ))}
      </CardContent>
    </Card>
  )
}

function StatisticNode({ node }: { node: ASTNode<StatisticNodeProps> }) {
  const trendVariant =
    node.props.trend === 'up'
      ? 'default'
      : node.props.trend === 'down'
        ? 'destructive'
        : 'secondary'
  return (
    <Card {...editorNodeAttrs(node.id)}>
      <CardContent className="grid gap-2">
        <div className="text-sm text-muted-foreground">{node.props.title}</div>
        <div className="text-2xl font-semibold tracking-tight">{node.props.value}</div>
        {node.props.description ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant={trendVariant}>{node.props.trend ?? 'neutral'}</Badge>
            <span>{node.props.description}</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function DescriptionsNode({ node }: { node: ASTNode<DescriptionsNodeProps> }) {
  const columnClasses = {
    1: 'md:grid-cols-1',
    2: 'md:grid-cols-2',
    3: 'md:grid-cols-3',
  } as const
  return (
    <div {...editorNodeAttrs(node.id)} className="grid gap-3">
      {node.props.title ? (
        <h4 className="m-0 text-sm font-semibold">{node.props.title}</h4>
      ) : null}
      <dl className={`grid grid-cols-1 gap-3 ${columnClasses[node.props.columns]}`}>
        {node.props.items.map((item) => (
          <div className="rounded-lg border border-border bg-background p-3" key={item.key}>
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="m-0 mt-1 text-sm font-medium">{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function TreeNode({ node }: { node: ASTNode<TreeNodeProps> }) {
  return (
    <Card {...editorNodeAttrs(node.id)}>
      <CardHeader>
        <CardTitle>{node.props.title ?? 'Tree'}</CardTitle>
      </CardHeader>
      <CardContent>
        <TreeItems items={node.props.items} />
      </CardContent>
    </Card>
  )
}

function TreeItems({ items }: { items: TreeItem[] }) {
  if (items.length === 0) {
    return <p className="m-0 text-sm text-muted-foreground">暂无层级数据</p>
  }
  return (
    <ul className="m-0 grid list-none gap-2 pl-0">
      {items.map((item) => (
        <li key={item.key}>
          <div className="rounded-md border border-border bg-background px-3 py-2 text-sm">
            {item.title}
          </div>
          {item.children?.length ? (
            <div className="ml-4 mt-2 border-l border-border pl-3">
              <TreeItems items={item.children} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function TreeTableNode({ node }: { node: ASTNode<TreeTableNodeProps> }) {
  const rows = flattenTreeItems(node.props.items)
  return (
    <Card {...editorNodeAttrs(node.id)}>
      <CardHeader>
        <CardTitle>{node.props.title ?? 'Tree Table'}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>名称</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>层级</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.item.key}>
                <TableCell>
                  <span style={{ paddingLeft: row.depth * 16 }}>{row.item.title}</span>
                </TableCell>
                <TableCell>{row.item.key}</TableCell>
                <TableCell>{row.depth + 1}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function HeadingNode({ node }: { node: ASTNode<HeadingNodeProps> }) {
  if (node.props.level === 1) {
    return <h1 {...editorNodeAttrs(node.id)} className="m-0 text-2xl font-bold">{node.props.text}</h1>
  }
  if (node.props.level === 2) {
    return <h2 {...editorNodeAttrs(node.id)} className="m-0 text-xl font-bold">{node.props.text}</h2>
  }
  return <h3 {...editorNodeAttrs(node.id)} className="m-0 text-base font-semibold">{node.props.text}</h3>
}

function TextNode({ node }: { node: ASTNode<TextNodeProps> }) {
  return (
    <p
      {...editorNodeAttrs(node.id)}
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
      {...editorNodeAttrs(node.id)}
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
      <form {...editorNodeAttrs(node.id)} className="grid gap-4" onSubmit={handleSubmit}>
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
    case 'date-range':
      {
        const range =
          typeof value === 'object' && value !== null
            ? value as { start?: string; end?: string }
            : {}
        control = (
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              {...common}
              aria-label={`${node.props.label} start`}
              onChange={(event) => updateValue({ ...range, start: event.target.value })}
              type="date"
              value={range.start ?? ''}
            />
            <Input
              aria-label={`${node.props.label} end`}
              onChange={(event) => updateValue({ ...range, end: event.target.value })}
              type="date"
              value={range.end ?? ''}
            />
          </div>
        )
      }
      break
    case 'upload':
      control = (
        <Input
          {...common}
          onChange={(event) =>
            updateValue(
              Array.from(event.target.files ?? []).map((file) => ({
                name: file.name,
                size: file.size,
                type: file.type,
              })),
            )}
          type="file"
        />
      )
      break
    case 'code-editor':
      control = (
        <Textarea
          {...common}
          className="font-mono"
          onChange={(event) => updateValue(event.target.value)}
          placeholder={node.props.placeholder ?? '{ }'}
          rows={8}
          value={typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value, null, 2)}
        />
      )
      break
    case 'cascader':
      control = (
        <NativeSelect
          {...common}
          onChange={(event) => updateValue(event.target.value)}
          value={typeof value === 'string' ? value : ''}
        >
          <option value="">请选择</option>
          {(node.props.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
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

  const multilineField =
    node.props.valueType === 'textarea' ||
    node.props.valueType === 'code-editor' ||
    node.props.valueType === 'date-range'

  return (
    <div
      {...editorNodeAttrs(node.id)}
      className={`grid gap-2 sm:grid-cols-[104px_minmax(0,1fr)] ${
        multilineField ? 'sm:items-start' : 'sm:items-center'
      }`}
    >
      <label
        className={`flex justify-end gap-0.5 whitespace-nowrap text-right text-sm font-medium leading-5 text-foreground ${
          multilineField ? 'pt-2' : ''
        }`}
        htmlFor={node.id}
      >
        {node.props.required ? (
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
        <span>{node.props.label}</span>
      </label>
      <div className="min-w-0">{control}</div>
    </div>
  )
}

function DialogNode({ node }: { node: ASTNode<DialogNodeProps> }) {
  const { emit, state } = useRuntime()
  const open = state.ui.dialogs[node.id] ?? false
  const triggerMode =
    node.props.triggerMode ?? (node.props.hideTrigger ? 'external' : 'inline')
  const showTrigger = triggerMode === 'inline' && !node.props.hideTrigger
  return (
    <div {...editorNodeAttrs(node.id)}>
      {showTrigger ? (
        <Button
          onClick={() => emit('dialog.openRequest', node.id, {})}
        >
          {node.props.triggerLabel}
        </Button>
      ) : null}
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

function DrawerNode({ node }: { node: ASTNode<DrawerNodeProps> }) {
  const { emit, state } = useRuntime()
  const open = state.ui.dialogs[node.id] ?? false
  return (
    <div {...editorNodeAttrs(node.id)}>
      <Button onClick={() => emit('dialog.openRequest', node.id, {})}>
        {node.props.triggerLabel}
      </Button>
      <Drawer
        onOpenChange={(nextOpen) =>
          emit(nextOpen ? 'dialog.openRequest' : 'dialog.closeRequest', node.id, {})
        }
        open={open}
      >
        <DrawerContent side={node.props.side}>
          <DrawerHeader>
            <DrawerTitle>{node.props.title}</DrawerTitle>
            {node.props.description ? (
              <DrawerDescription>{node.props.description}</DrawerDescription>
            ) : null}
          </DrawerHeader>
          <div className="grid gap-4 overflow-y-auto">
            {node.children?.map((child) => (
              <NodeRenderer key={child.id} node={child} />
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  )
}

function TabsNode({ node }: { node: ASTNode<TabsNodeProps> }) {
  const panels = (node.children ?? []).filter(
    (child) => child.type === 'tab-panel',
  ) as unknown as Array<ASTNode<TabPanelNodeProps>>
  return (
    <div {...editorNodeAttrs(node.id)}>
    <Tabs defaultValue={node.props.defaultValue}>
      <TabsList>
        {panels.map((panel) => (
          <TabsTrigger key={panel.id} value={panel.props.value}>
            {panel.props.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {panels.map((panel) => (
        <TabsContent className="grid gap-4" key={panel.id} value={panel.props.value}>
          {panel.props.description ? (
            <p className="m-0 text-sm text-muted-foreground">
              {panel.props.description}
            </p>
          ) : null}
          {panel.children?.map((child) => (
            <NodeRenderer key={child.id} node={child} />
          ))}
        </TabsContent>
      ))}
    </Tabs>
    </div>
  )
}

function TabPanelNode({ node }: { node: ASTNode<TabPanelNodeProps> }) {
  return (
    <div {...editorNodeAttrs(node.id)} className="grid gap-4">
      {node.children?.map((child) => (
        <NodeRenderer key={child.id} node={child} />
      ))}
    </div>
  )
}

function DataTableNode({ node }: { node: ASTNode<DataTableNodeProps> }) {
  const { document, emit, runAction } = useRuntime()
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
  const selectionFeature = node.features?.find(
    (feature) => feature.type === 'table.selection',
  )
  const columnVisibilityFeature = node.features?.find(
    (feature) => feature.type === 'table.columnVisibility',
  )
  const batchActionsFeature = node.features?.find(
    (feature) => feature.type === 'table.batchActions',
  )
  const advancedSearchFeature = node.features?.find(
    (feature) => feature.type === 'table.advancedSearch',
  )
  const inlineEditFeature = node.features?.find(
    (feature) => feature.type === 'table.inlineEdit',
  )
  const expandableRowFeature = node.features?.find(
    (feature) => feature.type === 'table.expandableRow',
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
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [advancedFilters, setAdvancedFilters] = useState<Record<string, string>>({})
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({})
  const [editedRows, setEditedRows] = useState<Record<string, DataRow>>({})
  const [savedViewName, setSavedViewName] = useState('')
  const [savedViews, setSavedViews] = useState<string[]>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => {
    const defaultHidden = Array.isArray(columnVisibilityFeature?.config.defaultHidden)
      ? columnVisibilityFeature.config.defaultHidden
      : []
    return Object.fromEntries(
      defaultHidden
        .filter((value): value is string => typeof value === 'string')
        .map((columnId) => [columnId, false]),
    )
  })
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
  const usesServerData =
    paginationFeature?.config.mode === 'server' ||
    sortingFeature?.config.mode === 'server' ||
    filterFeature?.config.mode === 'server' ||
    advancedSearchFeature?.config.mode === 'server'
  const queryParams = buildQueryParams({
    globalFilter,
    advancedFilters,
    pagination,
    sorting,
    usesServerData,
  })
  const queryParamString = queryParams.toString()
  const savedViewStorageKey = `pooka.tableView.${document.documentId}.${node.id}`
  const toolbarActions = getToolbarActions(node.props.toolbarActions)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const raw = window.localStorage.getItem(savedViewStorageKey)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>
      setSavedViews(Object.keys(parsed))
    } catch {
      setSavedViews([])
    }
  }, [savedViewStorageKey])

  const queryResult = useQuery({
    queryKey: [queryId, queryParamString],
    queryFn: async () => {
      if (!queryDefinition) return []
      const url = `${dataSource?.config.baseUrl ?? ''}${queryDefinition.path}${
        queryParamString ? `?${queryParamString}` : ''
      }`
      const response = await fetch(
        url,
      )
      if (!response.ok) throw new Error(`Query failed: ${response.status}`)
      return response.json() as Promise<unknown>
    },
  })
  const dataColumns: ColumnDef<DataRow>[] = (node.children ?? [])
    .filter((child) => child.type === 'table-column')
    .map((child) => {
      const props = child.props as unknown as TableColumnNodeProps
      return {
        id: child.id,
        accessorKey: props.field,
        header: props.title,
        cell: ({ getValue, row }) => {
          const rowId = getDataRowId(row.original, node.props.rowKey)
          const editedValue = editedRows[rowId]?.[props.field]
          const value = editedValue ?? getValue()
          if (!inlineEditFeature) return String(value ?? '—')
          return (
            <Input
              className="h-8 min-w-28"
              onChange={(event) =>
                setEditedRows((current) => ({
                  ...current,
                  [rowId]: {
                    ...row.original,
                    ...current[rowId],
                    [props.field]:
                      props.valueType === 'number'
                        ? Number(event.target.value)
                        : event.target.value,
                  },
                }))}
              value={value == null ? '' : String(value)}
            />
          )
        },
      }
    })
  const columns: ColumnDef<DataRow>[] = [
    ...(selectionFeature
      ? [{
          id: '__select',
          enableSorting: false,
          enableHiding: false,
          header: ({ table }) => (
            <Checkbox
              checked={table.getIsAllPageRowsSelected()}
              onCheckedChange={(checked) => table.toggleAllPageRowsSelected(Boolean(checked))}
            />
          ),
          cell: ({ row }) => (
            <Checkbox
              checked={row.getIsSelected()}
              onCheckedChange={(checked) => row.toggleSelected(Boolean(checked))}
            />
          ),
        } satisfies ColumnDef<DataRow>]
      : []),
    ...(expandableRowFeature
      ? [{
          id: '__expand',
          enableSorting: false,
          enableHiding: false,
          header: '',
          cell: ({ row }) => {
            const rowId = getDataRowId(row.original, node.props.rowKey)
            const expanded = Boolean(expandedRows[rowId])
            return (
              <Button
                onClick={() =>
                  setExpandedRows((current) => ({
                    ...current,
                    [rowId]: !expanded,
                  }))}
                size="xs"
                variant="ghost"
              >
                {expanded ? '收起' : '展开'}
              </Button>
            )
          },
        } satisfies ColumnDef<DataRow>]
      : []),
    ...dataColumns,
  ]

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

  const rows = normalizeRows(queryResult.data)
  const totalRows = normalizeTotal(queryResult.data) ?? rows?.length ?? demoRows.length

  const table = useReactTable({
    data: rows ?? demoRows,
    columns,
    state: { pagination, sorting, globalFilter, rowSelection, columnVisibility },
    getRowId: (row) => getDataRowId(row, node.props.rowKey),
    enableRowSelection: Boolean(selectionFeature),
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    manualPagination: usesServerData,
    manualSorting: usesServerData,
    manualFiltering: usesServerData,
    ...(usesServerData
      ? { pageCount: Math.max(1, Math.ceil(totalRows / pagination.pageSize)) }
      : {}),
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    ...(filterFeature && !usesServerData
      ? { getFilteredRowModel: getFilteredRowModel() }
      : {}),
    ...(sortingFeature && !usesServerData
      ? { getSortedRowModel: getSortedRowModel() }
      : {}),
  })

  const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original)

  function saveCurrentView() {
    const name = savedViewName.trim()
    if (!name || typeof window === 'undefined') return
    const raw = window.localStorage.getItem(savedViewStorageKey)
    const existing = raw ? JSON.parse(raw) as Record<string, unknown> : {}
    const next = {
      ...existing,
      [name]: { columnVisibility, sorting, pagination, globalFilter, advancedFilters },
    }
    window.localStorage.setItem(savedViewStorageKey, JSON.stringify(next))
    setSavedViews(Object.keys(next))
    setSavedViewName('')
  }

  function loadSavedView(name: string) {
    if (typeof window === 'undefined') return
    const raw = window.localStorage.getItem(savedViewStorageKey)
    if (!raw) return
    const view = (JSON.parse(raw) as Record<string, {
      columnVisibility?: VisibilityState
      sorting?: SortingState
      pagination?: PaginationState
      globalFilter?: string
      advancedFilters?: Record<string, string>
    }>)[name]
    if (!view) return
    setColumnVisibility(view.columnVisibility ?? {})
    setSorting(view.sorting ?? [])
    setPagination(view.pagination ?? pagination)
    setGlobalFilter(view.globalFilter ?? '')
    setAdvancedFilters(view.advancedFilters ?? {})
  }

  return (
    <Card {...editorNodeAttrs(node.id)} className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-border bg-muted/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold">DataTable</div>
          <div className="text-xs text-muted-foreground">
            {node.children?.length ?? 0} columns · query {node.props.queryId}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toolbarActions
            .filter((action) => action.group === 'primary')
            .map((action) => (
              <Button
                disabled={action.requireSelection === true && selectedRows.length === 0}
                key={action.id}
                onClick={() =>
                  runAction(action.actionId, node.id, {
                    actionId: action.id,
                    rows: selectedRows,
                    rowIds: selectedRows.map((row) => getDataRowId(row, node.props.rowKey)),
                  })}
                size="sm"
                variant={getToolbarActionVariant(action.tone)}
              >
                {action.label}
              </Button>
            ))}
          {batchActionsFeature ? (
            <>
              <Badge variant="outline">已选 {selectedRows.length}</Badge>
              {getConfiguredActions(batchActionsFeature.config.actions).map((action) => (
                <Button
                  disabled={action.requireSelection !== false && selectedRows.length === 0}
                  key={action.id}
                  onClick={() =>
                    emit('table.batchAction', node.id, {
                      actionId: action.id,
                      rows: selectedRows,
                      rowIds: selectedRows.map((row) => getDataRowId(row, node.props.rowKey)),
                    })}
                  size="sm"
                  variant={action.tone === 'destructive' ? 'destructive' : 'secondary'}
                >
                  {action.label}
                </Button>
              ))}
            </>
          ) : null}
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
          {advancedSearchFeature ? (
            <Popover>
              <PopoverTrigger>高级搜索</PopoverTrigger>
              <PopoverContent>
                <div className="grid gap-3">
                  <div className="text-sm font-semibold">高级搜索</div>
                  {getAdvancedSearchFields(advancedSearchFeature.config.fields).map((field) => (
                    <div
                      className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-3"
                      key={field.id}
                    >
                      <span className="whitespace-nowrap text-right text-sm text-foreground">
                        {field.label}
                      </span>
                      {field.valueType === 'select' ? (
                        <NativeSelect
                          onChange={(event) =>
                            setAdvancedFilters((current) => ({
                              ...current,
                              [field.field]: event.target.value,
                            }))}
                          value={advancedFilters[field.field] ?? ''}
                        >
                          <option value="">全部</option>
                          {(field.options ?? []).map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </NativeSelect>
                      ) : (
                        <Input
                          onChange={(event) =>
                            setAdvancedFilters((current) => ({
                              ...current,
                              [field.field]: event.target.value,
                            }))}
                          placeholder={field.placeholder}
                          type={field.valueType === 'number' ? 'number' : 'text'}
                          value={advancedFilters[field.field] ?? ''}
                        />
                      )}
                    </div>
                  ))}
                  <Button onClick={() => setAdvancedFilters({})} size="sm" variant="secondary">
                    清空条件
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          ) : null}
          {columnVisibilityFeature ? (
            <Popover>
              <PopoverTrigger>列设置</PopoverTrigger>
              <PopoverContent>
                <div className="grid gap-3">
                  <div className="text-sm font-semibold">列设置</div>
                  {table.getAllLeafColumns()
                    .filter((column) => column.getCanHide())
                    .map((column) => (
                      <Label className="flex-row items-center gap-2" key={column.id}>
                        <Checkbox
                          checked={column.getIsVisible()}
                          onCheckedChange={(checked) =>
                            column.toggleVisibility(Boolean(checked))}
                        />
                        <span>{String(column.columnDef.header ?? column.id)}</span>
                      </Label>
                    ))}
                </div>
              </PopoverContent>
            </Popover>
          ) : null}
          <Popover>
            <PopoverTrigger>Saved View</PopoverTrigger>
            <PopoverContent>
              <div className="grid gap-3">
                <div className="text-sm font-semibold">Saved View</div>
                <div className="flex gap-2">
                  <Input
                    onChange={(event) => setSavedViewName(event.target.value)}
                    placeholder="视图名称"
                    value={savedViewName}
                  />
                  <Button onClick={saveCurrentView} size="sm">保存</Button>
                </div>
                {savedViews.length > 0 ? (
                  <div className="grid gap-2">
                    {savedViews.map((name) => (
                      <Button
                        key={name}
                        onClick={() => loadSavedView(name)}
                        size="sm"
                        variant="secondary"
                      >
                        {name}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 text-sm text-muted-foreground">暂无保存视图</p>
                )}
              </div>
            </PopoverContent>
          </Popover>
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
                    {sortingFeature && header.column.getCanSort() ? (
                      <Button
                        className="h-auto p-0"
                        onClick={header.column.getToggleSortingHandler()}
                        variant="ghost"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === 'asc' ? '↑' : null}
                        {header.column.getIsSorted() === 'desc' ? '↓' : null}
                      </Button>
                    ) : (
                      <div className="flex items-center">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </div>
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
            <Fragment key={row.id}>
              <TableRow data-state={row.getIsSelected() ? 'selected' : undefined}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              {expandableRowFeature && expandedRows[row.id] ? (
                <TableRow key={`${row.id}-expanded`}>
                  <TableCell colSpan={row.getVisibleCells().length}>
                    <div className="rounded-lg bg-muted/60 p-3 text-sm">
                      <div className="mb-2 font-medium">展开行详情</div>
                      <pre className="m-0 overflow-auto text-xs">
                        {JSON.stringify(row.original, null, 2)}
                      </pre>
                    </div>
                  </TableCell>
                </TableRow>
              ) : null}
            </Fragment>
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

function normalizeRows(data: unknown): DataRow[] | undefined {
  if (Array.isArray(data)) return data as DataRow[]
  if (
    typeof data === 'object' &&
    data !== null &&
    Array.isArray((data as { items?: unknown }).items)
  ) {
    return (data as { items: DataRow[] }).items
  }
  return undefined
}

function normalizeTotal(data: unknown): number | undefined {
  if (typeof data !== 'object' || data === null) return undefined
  const total = (data as { total?: unknown }).total
  return typeof total === 'number' ? total : undefined
}

function getDataRowId(row: DataRow, rowKey: string): string {
  const value = row[rowKey] ?? row.id
  return value == null ? JSON.stringify(row) : String(value)
}

function buildQueryParams({
  globalFilter,
  advancedFilters,
  pagination,
  sorting,
  usesServerData,
}: {
  globalFilter: string
  advancedFilters: Record<string, string>
  pagination: PaginationState
  sorting: SortingState
  usesServerData: boolean
}) {
  const params = new URLSearchParams()
  if (!usesServerData) return params
  if (globalFilter.trim()) params.set('q', globalFilter.trim())
  for (const [key, value] of Object.entries(advancedFilters)) {
    if (value.trim()) params.set(key, value.trim())
  }
  const firstSort = sorting[0]
  if (firstSort) {
    params.set('sortBy', firstSort.id)
    params.set('sortDir', firstSort.desc ? 'desc' : 'asc')
  }
  params.set('page', String(pagination.pageIndex + 1))
  params.set('pageSize', String(pagination.pageSize))
  return params
}

function getConfiguredActions(value: unknown): Array<{
  id: string
  label: string
  tone?: string
  requireSelection?: boolean
}> {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is {
      id: string
      label: string
      tone?: string
      requireSelection?: boolean
    } =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.label === 'string',
  )
}

function getAdvancedSearchFields(value: unknown): Array<{
  id: string
  field: string
  label: string
  valueType: string
  placeholder?: string
  options?: Array<{ label: string; value: string }>
}> {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is {
      id: string
      field: string
      label: string
      valueType: string
      placeholder?: string
      options?: Array<{ label: string; value: string }>
    } =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.field === 'string' &&
      typeof item.label === 'string' &&
      typeof item.valueType === 'string',
  )
}

type ToolbarActionConfig = NonNullable<DataTableNodeProps['toolbarActions']>[number]

function getToolbarActions(value: unknown): ToolbarActionConfig[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is ToolbarActionConfig =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.label === 'string' &&
      typeof item.actionId === 'string' &&
      ['primary', 'batch', 'view', 'query'].includes(
        String((item as { group?: unknown }).group),
      ),
  )
}

function getToolbarActionVariant(
  tone: ToolbarActionConfig['tone'],
): 'default' | 'secondary' | 'destructive' | 'ghost' {
  if (tone === 'destructive') return 'destructive'
  if (tone === 'secondary') return 'secondary'
  return 'default'
}

function flattenTreeItems(
  items: TreeItem[],
  depth = 0,
): Array<{ item: TreeItem; depth: number }> {
  return items.flatMap((item) => [
    { item, depth },
    ...flattenTreeItems(item.children ?? [], depth + 1),
  ])
}
