import type {
  ASTNode,
  PageDocument,
  ToolDefinition,
  ToolResult,
} from '@pooka/protocol'
import type { AgentContext, DocumentNodeSummary } from './types'

export interface ResolveAgentContextInput {
  document: PageDocument
  tools: ToolDefinition[]
  selectedNodeIds?: string[]
  recentResults?: ToolResult[]
}

export function resolveAgentContext(
  input: ResolveAgentContextInput,
): AgentContext {
  const context: AgentContext = {
    document: {
      documentId: input.document.documentId,
      revision: input.document.revision,
      title: input.document.metadata.title,
      nodes: summarizeNodes(input.document.root),
    },
    availableTools: input.tools.map((tool) => ({
      name: tool.name,
      version: tool.version,
      kind: tool.kind,
      description: tool.description,
    })),
    recentResults: input.recentResults ?? [],
  }
  if (input.selectedNodeIds?.length) {
    context.selection = { nodeIds: input.selectedNodeIds }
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
