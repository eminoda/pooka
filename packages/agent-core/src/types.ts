import type { ToolResult } from '@pooka/protocol'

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
}

export interface AgentContext {
  document: DocumentSummary
  selection?: { nodeIds: string[] }
  availableTools: ToolSummary[]
  recentResults: ToolResult[]
}
