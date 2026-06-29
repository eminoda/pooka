import type {
  ASTNode,
  BindingDefinition,
  Diagnostic,
  PageDocument,
  PatchOperation,
  ToolDefinition,
  ToolResult,
} from '@pooka/protocol'
import type {
  AgentContext,
  AgentSelectionInput,
  ContextBudget,
  DocumentNodeSummary,
  RecentChangeSummary,
  SelectionContext,
} from './types'

export interface RecentChangeInput {
  id: string
  reason: string
  source: string
  revision: number
  changedNodeIds: string[]
  operations: PatchOperation[]
}

export interface ResolveAgentContextInput {
  document: PageDocument
  tools: ToolDefinition[]
  selection?: AgentSelectionInput
  selectedNodeIds?: string[]
  recentResults?: ToolResult[]
  diagnostics?: Diagnostic[]
  recentChanges?: RecentChangeInput[]
  conversationSummary?: string
  messageCount?: number
  budget?: Partial<Pick<ContextBudget, 'maxNodes' | 'maxTools' | 'maxDiagnostics' | 'maxRecentChanges'>>
}

export function resolveAgentContext(
  input: ResolveAgentContextInput,
): AgentContext {
  const budget = resolveBudget(input)
  const allNodes = summarizeNodes(input.document.root)
  const nodes = allNodes.slice(0, budget.maxNodes)
  const tools = input.tools.slice(0, budget.maxTools)
  const diagnostics = (input.diagnostics ?? []).slice(0, budget.maxDiagnostics)
  const recentChanges = (input.recentChanges ?? []).slice(-budget.maxRecentChanges)
  const context: AgentContext = {
    version: 'agent-context/v1',
    generatedAt: new Date().toISOString(),
    budget: {
      ...budget,
      truncated: {
        nodes: allNodes.length > nodes.length,
        tools: input.tools.length > tools.length,
        diagnostics: (input.diagnostics ?? []).length > diagnostics.length,
        recentChanges: (input.recentChanges ?? []).length > recentChanges.length,
      },
    },
    document: {
      documentId: input.document.documentId,
      revision: input.document.revision,
      title: input.document.metadata.title,
      nodes,
    },
    availableTools: tools.map((tool) => ({
      name: tool.name,
      version: tool.version,
      kind: tool.kind,
      description: tool.description,
      requiredCapabilities: tool.requiredCapabilities,
      requiresConfirmation: tool.requiresConfirmation === true,
    })),
    recentResults: input.recentResults ?? [],
    diagnostics,
    capability: resolveCapabilityContext(tools, input.selection),
    data: resolveDataContext(input.document),
    errors: resolveErrorContext(diagnostics),
    recentChanges: {
      changedNodeIds: unique(recentChanges.flatMap((change) => change.changedNodeIds)),
      transactions: recentChanges.map(summarizeRecentChange),
      toolResults: input.recentResults ?? [],
    },
    conversation: {
      summary: input.conversationSummary ?? 'No persisted conversation summary yet.',
      persisted: Boolean(input.conversationSummary),
      messageCount: input.messageCount ?? 0,
    },
    plan: {
      stages: [
        { name: 'plan', status: 'available', description: 'Draft a structured edit plan before tool execution.' },
        { name: 'execute', status: 'available', description: 'Execute confirmed tool calls through Tool Gateway.' },
        { name: 'verify', status: 'available', description: 'Verify diagnostics, changed nodes and resulting document state.' },
      ],
    },
    diffPreview: {
      requiresConfirmation: tools.some((tool) => tool.requiresConfirmation),
      pendingChanges: recentChanges.map(summarizeRecentChange),
      confirmableToolKinds: unique(
        tools.filter((tool) => tool.requiresConfirmation).map((tool) => tool.kind),
      ),
    },
    hints: {
      mustUseTools: true,
      mustNotInventNodeIds: true,
      ...(input.selection?.selectedNodeId
        ? { preferredTargetNodeId: input.selection.selectedNodeId }
        : {}),
    },
  }
  const selection = resolveSelectionContext(input.document.root, allNodes, input)
  if (selection) {
    context.selection = selection
  }
  return context
}

export function summarizeNodes(
  node: ASTNode,
  path: string[] = [],
): DocumentNodeSummary[] {
  const currentPath = [...path, node.id]
  const label = readLabel(node)
  return [
    {
      id: node.id,
      type: node.type,
      path: currentPath,
      ...(label ? { label } : {}),
    },
    ...(node.children ?? []).flatMap((child) =>
      summarizeNodes(child, currentPath),
    ),
  ]
}

function readLabel(node: ASTNode): string | undefined {
  for (const key of ['title', 'label', 'name', 'triggerLabel']) {
    const value = node.props[key]
    if (typeof value === 'string' && value) return value
  }
  return undefined
}

function resolveSelectionContext(
  root: ASTNode,
  nodes: DocumentNodeSummary[],
  input: ResolveAgentContextInput,
): SelectionContext | undefined {
  const selectedNodeId =
    input.selection?.selectedNodeId ?? input.selectedNodeIds?.[0] ?? undefined
  const hoveredNodeId = input.selection?.hoveredNodeId ?? undefined
  if (!selectedNodeId && !hoveredNodeId && !input.selection?.focusedPanel) return undefined

  const selectedLocation = selectedNodeId
    ? findNodeLocation(root, selectedNodeId)
    : undefined
  const selectedNode = selectedNodeId
    ? nodes.find((node) => node.id === selectedNodeId)
    : undefined
  const parentNode = selectedLocation?.parent
    ? nodes.find((node) => node.id === selectedLocation.parent?.id)
    : undefined
  const siblings = selectedLocation?.parent?.children ?? []
  const childNodeIds = selectedLocation?.node.children?.map((child) => child.id) ?? []

  return {
    ...(selectedNodeId ? { selectedNodeId } : {}),
    ...(hoveredNodeId ? { hoveredNodeId } : {}),
    ...(input.selection?.focusedPanel ? { focusedPanel: input.selection.focusedPanel } : {}),
    ...(input.selection?.selectionSource ? { selectionSource: input.selection.selectionSource } : {}),
    ...(selectedNode ? { selectedNode } : {}),
    ...(parentNode ? { parentNode } : {}),
    childNodeIds,
    siblingNodeIds: siblings.map((sibling) => sibling.id),
    availableOperations: selectedNodeId
      ? ['node.update', 'node.move', 'node.copy', 'node.remove', 'node.addChild']
      : ['node.select'],
  }
}

function findNodeLocation(
  root: ASTNode,
  nodeId: string,
  parent?: ASTNode,
): { node: ASTNode; parent?: ASTNode } | undefined {
  if (root.id === nodeId) {
    return parent ? { node: root, parent } : { node: root }
  }
  for (const child of root.children ?? []) {
    const found = findNodeLocation(child, nodeId, root)
    if (found) return found
  }
  return undefined
}

function resolveBudget(input: ResolveAgentContextInput): Pick<ContextBudget, 'maxNodes' | 'maxTools' | 'maxDiagnostics' | 'maxRecentChanges'> {
  return {
    maxNodes: input.budget?.maxNodes ?? 80,
    maxTools: input.budget?.maxTools ?? 80,
    maxDiagnostics: input.budget?.maxDiagnostics ?? 12,
    maxRecentChanges: input.budget?.maxRecentChanges ?? 8,
  }
}

function resolveCapabilityContext(
  tools: ToolDefinition[],
  selection?: AgentSelectionInput,
): AgentContext['capability'] {
  const capabilityIds = unique(tools.flatMap((tool) => tool.requiredCapabilities))
  return {
    actor: 'ai',
    scope: 'playground',
    capabilities: [
      ...capabilityIds.map((id) => ({
        id,
        allowed: true,
        source: 'tool' as const,
        reason: 'Registered built-in tool capability available in playground.',
      })),
      ...(selection?.selectedNodeId
        ? [{
            id: 'selection.targetNode',
            allowed: true,
            source: 'selection' as const,
            reason: `Selected node ${selection.selectedNodeId} can be used as the edit target.`,
          }]
        : []),
    ],
  }
}

function resolveDataContext(document: PageDocument): AgentContext['data'] {
  return {
    dataSources: document.dataSources.map((source) => ({
      id: source.id,
      type: source.type,
      ...(typeof source.config.baseUrl === 'string'
        ? { baseUrl: source.config.baseUrl }
        : {}),
    })),
    queries: document.queries.map((query) => ({
      id: query.id,
      dataSourceId: query.dataSourceId,
      method: query.method,
      path: query.path,
      params: Object.keys(query.params ?? {}),
    })),
    bindings: document.bindings.map(summarizeBinding),
    fields: collectFieldSummaries(document.root),
  }
}

function summarizeBinding(binding: BindingDefinition): AgentContext['data']['bindings'][number] {
  return {
    id: binding.id,
    targetNodeId: binding.target.nodeId,
    targetProp: binding.target.prop,
    sourceKind: binding.source.kind,
    ...(binding.source.kind === 'query' ? { queryId: binding.source.queryId } : {}),
  }
}

function collectFieldSummaries(node: ASTNode): AgentContext['data']['fields'] {
  const current =
    node.type === 'field'
      ? [{
          nodeId: node.id,
          name: String(node.props.name ?? ''),
          label: String(node.props.label ?? ''),
          valueType: String(node.props.valueType ?? ''),
          required: Boolean(node.props.required),
        }]
      : []
  return [
    ...current,
    ...(node.children ?? []).flatMap((child) => collectFieldSummaries(child)),
  ]
}

function resolveErrorContext(diagnostics: Diagnostic[]): AgentContext['errors'] {
  return {
    diagnostics,
    hasErrors: diagnostics.some((diagnostic) => diagnostic.severity === 'error'),
    errorCount: diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length,
    warningCount: diagnostics.filter((diagnostic) => diagnostic.severity === 'warning').length,
  }
}

function summarizeRecentChange(change: RecentChangeInput): RecentChangeSummary {
  return {
    id: change.id,
    reason: change.reason,
    source: change.source,
    revision: change.revision,
    changedNodeIds: change.changedNodeIds,
    operationTypes: change.operations.map((operation) => operation.op),
  }
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}
