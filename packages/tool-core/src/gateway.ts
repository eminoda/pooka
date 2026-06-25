import type {
  CapabilityRegistry,
  PolicyRegistry,
} from '@pooka/capability-core'
import { applyDocumentTransaction } from '@pooka/document-core'
import type {
  DocumentTransaction,
  PageDocument,
  RuntimeActionDefinition,
  ToolCall,
  ToolDefinition,
  ToolResult,
} from '@pooka/protocol'

export interface ToolExecutionContext {
  document?: PageDocument
  runRuntimeAction?: (action: RuntimeActionDefinition) => Promise<unknown>
  confirmed?: boolean
}

export type ToolEffect =
  | { kind: 'document.transaction'; transaction: DocumentTransaction }
  | { kind: 'document.replace'; document: PageDocument }
  | { kind: 'runtime.action'; action: RuntimeActionDefinition }
  | { kind: 'query.result'; data: unknown }

export interface RegisteredTool<Input = unknown>
  extends ToolDefinition<Input> {
  execute(
    input: Input,
    context: ToolExecutionContext,
  ): Promise<ToolEffect> | ToolEffect
}

export class ToolRegistry {
  private tools = new Map<string, Map<number, RegisteredTool>>()

  register(tool: RegisteredTool): void {
    const versions = this.tools.get(tool.name) ?? new Map()
    if (versions.has(tool.version)) {
      throw new Error(`Tool already registered: ${tool.name}@${tool.version}`)
    }
    versions.set(tool.version, tool)
    this.tools.set(tool.name, versions)
  }

  resolve(name: string, version?: number): RegisteredTool | undefined {
    const versions = this.tools.get(name)
    if (!versions) return undefined
    if (version !== undefined) return versions.get(version)
    return versions.get(Math.max(...versions.keys()))
  }

  list(): RegisteredTool[] {
    return [...this.tools.values()].flatMap((versions) => [...versions.values()])
  }
}

export class ToolGateway {
  constructor(
    private readonly tools: ToolRegistry,
    private readonly capabilities: CapabilityRegistry,
    private readonly policies: PolicyRegistry,
  ) {}

  async execute(
    call: ToolCall,
    context: ToolExecutionContext,
  ): Promise<ToolResult<{ document?: PageDocument; output?: unknown }>> {
    const tool = this.tools.resolve(call.tool, call.version)
    if (!tool) {
      return failure('TOOL_NOT_FOUND', `Tool not found: ${call.tool}`, false)
    }

    const policyDecision = this.policies.evaluate({
      toolName: tool.name,
      toolKind: tool.kind,
      ...(context.document ? { document: context.document } : {}),
    })
    if (!policyDecision.allowed) {
      return failure(
        'POLICY_DENIED',
        policyDecision.reason ?? `Policy denied: ${tool.name}`,
        false,
      )
    }

    const parsed = tool.inputSchema.safeParse(call.args)
    if (!parsed.success) {
      return {
        ...failure<{ document?: PageDocument; output?: unknown }>(
          'TOOL_INPUT_INVALID',
          'Tool input is invalid',
          true,
        ),
        diagnostics: parsed.error.issues.map((issue) => ({
          code: 'TOOL_INPUT_INVALID',
          severity: 'error',
          message: issue.message,
          path: issue.path.map(String),
        })),
      }
    }

    if (tool.requiresConfirmation && !context.confirmed) {
      return failure(
        'TOOL_CONFIRMATION_REQUIRED',
        `Tool requires confirmation: ${tool.name}`,
        true,
      )
    }

    for (const capability of tool.requiredCapabilities) {
      const decision = this.capabilities.evaluate({
        capability,
        ...(context.document ? { document: context.document } : {}),
      })
      if (!decision.allowed) {
        return failure(
          'CAPABILITY_DENIED',
          decision.reason ?? `Capability denied: ${capability}`,
          false,
        )
      }
    }

    const effect = await tool.execute(parsed.data, context)
    if (effect.kind === 'query.result') {
      return { ok: true, data: { output: effect.data }, diagnostics: [] }
    }
    if (effect.kind === 'document.replace') {
      return {
        ok: true,
        data: { document: effect.document },
        diagnostics: [],
      }
    }
    if (effect.kind === 'runtime.action') {
      if (!context.runRuntimeAction) {
        return failure(
          'TOOL_RUNTIME_REQUIRED',
          'Runtime tool requires an active runtime action runner',
          false,
        )
      }
      const output = await context.runRuntimeAction(effect.action)
      return { ok: true, data: { output }, diagnostics: [] }
    }
    if (!context.document) {
      return failure(
        'TOOL_DOCUMENT_REQUIRED',
        'Tool requires an active document',
        false,
      )
    }

    const result = applyDocumentTransaction(
      context.document,
      effect.transaction,
    )
    if (!result.ok) {
      return {
        ok: false,
        diagnostics: result.diagnostics,
        error: {
          code: 'TOOL_TRANSACTION_FAILED',
          message: 'Document transaction failed',
          recoverable: true,
        },
      }
    }
    return {
      ok: true,
      data: { document: result.document },
      effect: {
        transactionId: result.transactionId,
        changedNodeIds: result.changedNodeIds,
      },
      diagnostics: result.diagnostics,
    }
  }
}

function failure<T = { document?: PageDocument; output?: unknown }>(
  code: string,
  message: string,
  recoverable: boolean,
): ToolResult<T> {
  return {
    ok: false,
    diagnostics: [],
    error: { code, message, recoverable },
  }
}
