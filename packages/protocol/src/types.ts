export type DiagnosticSeverity = 'info' | 'warning' | 'error'

export interface Diagnostic {
  code: string
  severity: DiagnosticSeverity
  message: string
  nodeId?: string
  path?: string[]
}

export type ValueType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'

export interface FeatureInstance {
  type: string
  version: number
  config: Record<string, unknown>
}

export interface RendererSlotDefinition {
  name: string
  multiple: boolean
}

export interface NodeDefinition<Props = Record<string, unknown>> {
  type: string
  version: number
  propsSchema: {
    safeParse(value: unknown): {
      success: boolean
      error?: {
        issues: Array<{ message: string; path: PropertyKey[] }>
      }
    }
  }
  allowedParents: string[] | '*'
  allowedChildren: string[] | '*'
  supportedFeatures: string[]
  rendererSlots: RendererSlotDefinition[]
  createDefaultProps(): Props
}

export interface FeatureDefinition<Config = Record<string, unknown>> {
  type: string
  version: number
  targets: string[]
  configSchema: {
    safeParse(value: unknown): {
      success: boolean
      data?: Config
      error?: {
        issues: Array<{ message: string; path: PropertyKey[] }>
      }
    }
  }
  conflicts: string[]
  requiredFeatures: string[]
}

export interface ASTNode<Props = Record<string, unknown>> {
  id: string
  type: string
  version: number
  props: Props
  features?: FeatureInstance[]
  children?: ASTNode[]
}

export interface PageNodeProps {
  title: string
}

export interface DataTableNodeProps {
  queryId: string
  rowKey: string
  toolbarActions?: ToolbarAction[]
}

export interface ToolbarAction {
  id: string
  label: string
  actionId: string
  group: 'primary' | 'batch' | 'view' | 'query'
  tone?: 'default' | 'primary' | 'secondary' | 'destructive'
  requireSelection?: boolean
}

export interface TableColumnNodeProps {
  field: string
  title: string
  valueType: ValueType
}

export interface StackNodeProps {
  gap: 'sm' | 'md' | 'lg'
}

export interface GridNodeProps {
  columns: 1 | 2 | 3 | 4
  gap: 'sm' | 'md' | 'lg'
}

export interface SectionNodeProps {
  title?: string
  description?: string
}

export interface StatisticNodeProps {
  title: string
  value: string
  description?: string
  trend?: 'up' | 'down' | 'neutral'
}

export interface DescriptionsItem {
  key: string
  label: string
  value: string
}

export interface DescriptionsNodeProps {
  title?: string
  columns: 1 | 2 | 3
  items: DescriptionsItem[]
}

export interface TreeItem {
  key: string
  title: string
  children?: TreeItem[]
}

export interface TreeNodeProps {
  title?: string
  items: TreeItem[]
}

export interface TreeTableNodeProps {
  title?: string
  items: TreeItem[]
}

export interface CardNodeProps {
  title?: string
  description?: string
}

export interface HeadingNodeProps {
  text: string
  level: 1 | 2 | 3
}

export interface TextNodeProps {
  text: string
  tone: 'default' | 'muted'
}

export interface ButtonNodeProps {
  label: string
  tone: 'primary' | 'secondary' | 'destructive'
  actionId?: string
}

export interface FormNodeProps {
  submitLabel: string
  submitActionId?: string
}

export interface FieldOption {
  label: string
  value: string
}

export interface FieldNodeProps {
  name: string
  label: string
  valueType:
    | 'text'
    | 'textarea'
    | 'number'
    | 'select'
    | 'boolean'
    | 'date'
    | 'datetime'
    | 'date-range'
    | 'upload'
    | 'code-editor'
    | 'cascader'
  required: boolean
  placeholder?: string
  options?: FieldOption[]
}

export interface DialogNodeProps {
  title: string
  description?: string
  triggerLabel: string
  triggerMode?: 'inline' | 'external' | 'none'
  hideTrigger?: boolean
}

export interface DrawerNodeProps {
  title: string
  description?: string
  triggerLabel: string
  side: 'left' | 'right'
}

export interface TabsNodeProps {
  defaultValue: string
}

export interface TabPanelNodeProps {
  value: string
  label: string
  description?: string
}

export interface RuntimeActionDefinition {
  id: string
  type: string
  version: number
  input?: Record<string, ValueExpression | unknown>
  onSuccess?: string[]
  onError?: string[]
}

export type ValueExpression =
  | { kind: 'literal'; value: unknown }
  | { kind: 'state'; path: string[] }
  | { kind: 'event'; path: string[] }
  | { kind: 'query'; queryId: string; path?: string[] }
  | { kind: 'context'; key: string }

export interface EventBinding {
  id: string
  sourceNodeId: string
  event: string
  actions: string[]
}

export interface DataSourceDefinition {
  id: string
  type: 'http'
  config: {
    baseUrl: string
  }
}

export interface BindingDefinition {
  id: string
  target: {
    nodeId: string
    prop: string
  }
  source: ValueExpression
}

export interface RuntimeState {
  ui: {
    dialogs: Record<string, boolean>
  }
  forms: Record<
    string,
    {
      values: Record<string, unknown>
      errors: Record<string, string[]>
      submitting: boolean
    }
  >
  selections: Record<string, { entityIds: string[] }>
  transient: {
    messages: Array<{ id: string; tone: string; text: string }>
  }
}

export type RuntimeMutation =
  | { type: 'dialog.setOpen'; dialogId: string; open: boolean }
  | { type: 'form.setValues'; formId: string; values: Record<string, unknown> }
  | { type: 'form.setSubmitting'; formId: string; submitting: boolean }
  | { type: 'selection.replace'; nodeId: string; entityIds: string[] }
  | {
      type: 'feedback.push'
      message: { id: string; tone: string; text: string }
    }

export interface UIEvent<Payload = unknown> {
  id: string
  type: string
  sourceNodeId: string
  runtimeId: string
  payload: Payload
  occurredAt: string
}

export interface QueryDefinition {
  id: string
  dataSourceId: string
  method: 'GET'
  path: string
  params?: Record<string, ValueExpression | unknown>
}

export interface PageDocument {
  documentId: string
  schemaVersion: string
  revision: number
  root: ASTNode
  dataSources: DataSourceDefinition[]
  queries: QueryDefinition[]
  bindings: BindingDefinition[]
  actions: RuntimeActionDefinition[]
  eventBindings: EventBinding[]
  metadata: {
    title: string
    createdAt: string
    updatedAt: string
  }
}

export type DocumentResourceCollection =
  | 'actions'
  | 'queries'
  | 'bindings'
  | 'eventBindings'

export type DocumentResourceItem =
  | RuntimeActionDefinition
  | QueryDefinition
  | BindingDefinition
  | EventBinding

export interface AddNodeOperation {
  op: 'node.add'
  parentId: string
  index?: number
  node: ASTNode
}

export interface RemoveNodeOperation {
  op: 'node.remove'
  nodeId: string
  expectedParentId?: string
}

export interface MoveNodeOperation {
  op: 'node.move'
  nodeId: string
  parentId: string
  index: number
}

export interface UpdateNodePropsOperation {
  op: 'node.props.update'
  nodeId: string
  changes: Record<string, unknown>
  unset?: string[]
}

export interface AddFeatureOperation {
  op: 'feature.add'
  nodeId: string
  feature: FeatureInstance
}

export interface UpdateFeatureOperation {
  op: 'feature.update'
  nodeId: string
  featureType: string
  config: Record<string, unknown>
  replace?: boolean
}

export interface RemoveFeatureOperation {
  op: 'feature.remove'
  nodeId: string
  featureType: string
}

export interface AddResourceOperation {
  op: 'resource.add'
  collection: DocumentResourceCollection
  item: DocumentResourceItem
}

export interface UpdateResourceOperation {
  op: 'resource.update'
  collection: DocumentResourceCollection
  id: string
  changes: Record<string, unknown>
  unset?: string[]
}

export interface RemoveResourceOperation {
  op: 'resource.remove'
  collection: DocumentResourceCollection
  id: string
}

export type PatchOperation =
  | AddNodeOperation
  | RemoveNodeOperation
  | MoveNodeOperation
  | UpdateNodePropsOperation
  | AddFeatureOperation
  | UpdateFeatureOperation
  | RemoveFeatureOperation
  | AddResourceOperation
  | UpdateResourceOperation
  | RemoveResourceOperation

export interface DocumentTransaction {
  id: string
  baseRevision: number
  operations: PatchOperation[]
  metadata: {
    source: 'ai' | 'user' | 'system' | 'migration'
    createdAt: string
    toolCallId?: string
    reason?: string
  }
}

export interface TransactionSuccess {
  ok: true
  document: PageDocument
  transactionId: string
  previousRevision: number
  revision: number
  changedNodeIds: string[]
  inverseTransaction: DocumentTransaction
  diagnostics: Diagnostic[]
}

export interface TransactionFailure {
  ok: false
  document: PageDocument
  transactionId: string
  diagnostics: Diagnostic[]
}

export type TransactionResult = TransactionSuccess | TransactionFailure

export type ToolKind = 'design' | 'runtime' | 'query' | 'admin'

export interface ToolCall {
  id: string
  tool: string
  version?: number
  args: unknown
}

export interface ToolDefinition<Input = unknown> {
  name: string
  version: number
  kind: ToolKind
  description: string
  inputSchema: {
    safeParse(value: unknown):
      | { success: true; data: Input }
      | {
          success: false
          error: { issues: Array<{ message: string; path: PropertyKey[] }> }
        }
  }
  requiredCapabilities: string[]
  requiresConfirmation?: boolean
}

export interface ToolResult<T = unknown> {
  ok: boolean
  data?: T
  effect?: {
    transactionId?: string
    changedNodeIds?: string[]
  }
  diagnostics: Diagnostic[]
  error?: {
    code: string
    message: string
    recoverable: boolean
  }
}

export interface CapabilityDecision {
  allowed: boolean
  constraints?: Record<string, unknown>
  reason?: string
}

export interface PreviewNodeRect {
  x: number
  y: number
  width: number
  height: number
}

export type EditorPreviewMessage =
  | {
      type: 'pooka.preview.document'
      document: PageDocument
    }
  | {
      type: 'pooka.preview.selection'
      selectedNodeId: string | null
      hoveredNodeId: string | null
    }
  | {
      type: 'pooka.preview.viewport'
      device: 'desktop' | 'tablet' | 'mobile'
      zoom: number
    }
  | {
      type: 'pooka.preview.revealNode'
      nodeId: string
    }
  | {
      type: 'pooka.preview.nodeHover'
      nodeId: string | null
      rect?: PreviewNodeRect | undefined
    }
  | {
      type: 'pooka.preview.nodeSelect'
      nodeId: string
      rect?: PreviewNodeRect | undefined
    }
  | {
      type: 'pooka.preview.nodeRect'
      nodeId: string
      rect: PreviewNodeRect | null
    }
