import type { Diagnostic, ToolResult } from '@pooka/protocol'

export type ChatRole = 'user' | 'assistant' | 'system'

export type ChatPart =
  | { type: 'text'; text: string }
  | {
      type: 'tool'
      toolCallId: string
      toolName: string
      state: 'pending' | 'running' | 'success' | 'error'
      input?: unknown
      output?: ToolResult
    }

export interface ChatMessage {
  id: string
  role: ChatRole
  parts: ChatPart[]
  createdAt: string
}

export interface DocumentNodeSummary {
  id: string
  type: string
  label?: string
  path: string[]
}

export interface DocumentSummary {
  documentId: string
  revision: number
  title: string
  nodes: DocumentNodeSummary[]
}

export interface ToolSummary {
  name: string
  version: number
  kind: string
  description: string
  requiredCapabilities: string[]
  requiresConfirmation: boolean
}

export interface AgentSelectionInput {
  selectedNodeId?: string | null
  hoveredNodeId?: string | null
  focusedPanel?: string | null
  selectionSource?: string | null
}

export interface SelectionContext {
  selectedNodeId?: string
  hoveredNodeId?: string
  focusedPanel?: string
  selectionSource?: string
  selectedNode?: DocumentNodeSummary
  parentNode?: DocumentNodeSummary
  childNodeIds: string[]
  siblingNodeIds: string[]
  availableOperations: string[]
}

export interface CapabilityContext {
  actor: 'user' | 'ai' | 'system'
  scope: 'playground'
  capabilities: Array<{
    id: string
    allowed: boolean
    source: 'tool' | 'selection' | 'system'
    reason?: string
  }>
}

export interface DataContext {
  dataSources: Array<{
    id: string
    type: string
    baseUrl?: string
  }>
  queries: Array<{
    id: string
    dataSourceId: string
    method: string
    path: string
    params: string[]
  }>
  bindings: Array<{
    id: string
    targetNodeId: string
    targetProp: string
    sourceKind: string
    queryId?: string
  }>
  fields: Array<{
    nodeId: string
    name: string
    label: string
    valueType: string
    required: boolean
  }>
}

export interface ErrorContext {
  diagnostics: Diagnostic[]
  hasErrors: boolean
  errorCount: number
  warningCount: number
}

export interface RecentChangeSummary {
  id: string
  reason: string
  source: string
  revision: number
  changedNodeIds: string[]
  operationTypes: string[]
}

export interface RecentChangeContext {
  changedNodeIds: string[]
  transactions: RecentChangeSummary[]
  toolResults: ToolResult[]
}

export interface ContextBudget {
  maxNodes: number
  maxTools: number
  maxDiagnostics: number
  maxRecentChanges: number
  truncated: {
    nodes: boolean
    tools: boolean
    diagnostics: boolean
    recentChanges: boolean
  }
}

export interface ConversationContext {
  summary: string
  persisted: boolean
  messageCount: number
}

export interface AgentPlanContext {
  stages: Array<{
    name: 'plan' | 'execute' | 'verify'
    status: 'available' | 'pending' | 'completed'
    description: string
  }>
}

export interface DiffPreviewContext {
  requiresConfirmation: boolean
  pendingChanges: RecentChangeSummary[]
  confirmableToolKinds: string[]
}

export interface AgentContextHints {
  mustUseTools: boolean
  mustNotInventNodeIds: boolean
  preferredTargetNodeId?: string
}

export interface AgentContext {
  version: 'agent-context/v1'
  generatedAt: string
  budget: ContextBudget
  document: DocumentSummary
  selection?: SelectionContext
  capability: CapabilityContext
  data: DataContext
  errors: ErrorContext
  recentChanges: RecentChangeContext
  conversation: ConversationContext
  plan: AgentPlanContext
  diffPreview: DiffPreviewContext
  hints: AgentContextHints
  availableTools: ToolSummary[]
  recentResults: ToolResult[]
  diagnostics: Diagnostic[]
}
