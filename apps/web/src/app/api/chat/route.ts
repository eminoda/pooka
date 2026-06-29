import {
  resolveAgentContext,
  type AgentSelectionInput,
  type RecentChangeInput,
} from '@pooka/agent-core'
import {
  createBuiltinCapabilityRegistry,
  createBuiltinPolicyRegistry,
} from '@pooka/capability-core'
import type { Diagnostic, PageDocument, ToolResult } from '@pooka/protocol'
import {
  createBuiltinToolRegistry,
  ToolGateway,
} from '@pooka/tool-core'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  tool,
  type ToolSet,
  type UIMessage,
} from 'ai'
import type { ZodTypeAny } from 'zod'

interface ChatRequest {
  messages: UIMessage[]
  document: PageDocument
  selection?: AgentSelectionInput
  diagnostics?: Diagnostic[]
  recentChanges?: RecentChangeInput[]
  messageCount?: number
}

function resolveModel() {
  const apiKey = process.env.AI_API_KEY

  // 方式一：直连 OpenAI 兼容接口（阿里云百炼、DeepSeek 等）。
  // 使用 openai-compatible provider，避免把未知模型误判为 OpenAI reasoning model
  // 后产生 developer role，从而不再需要 fetch 层改写请求体。
  if (process.env.AI_BASE_URL) {
    const provider = createOpenAICompatible({
      name: process.env.AI_PROVIDER_NAME ?? 'openai-compatible',
      baseURL: process.env.AI_BASE_URL,
      ...(apiKey ? { apiKey } : {}),
    })
    return provider(process.env.AI_MODEL ?? 'qwen-plus')
  }

  // 方式二：通过 Vercel AI Gateway。
  // AI SDK 会从 AI_API_KEY 读取 Gateway key；AI_MODEL 使用 provider/model 格式。
  if (apiKey) {
    return process.env.AI_MODEL ?? 'openai/gpt-4.1-mini'
  }

  return null
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as ChatRequest
  const tools = createBuiltinToolRegistry()
  const context = resolveAgentContext({
    document: body.document,
    tools: tools.list(),
    ...(body.selection ? { selection: body.selection } : {}),
    diagnostics: body.diagnostics ?? [],
    recentChanges: body.recentChanges ?? [],
    messageCount: body.messageCount ?? body.messages.length,
  })

  const model = resolveModel()
  if (!model) {
    return createMockResponse(body)
  }

  let activeDocument = body.document
  const gateway = new ToolGateway(
    tools,
    createBuiltinCapabilityRegistry(),
    createBuiltinPolicyRegistry(),
  )
  const aiTools: ToolSet = Object.fromEntries(
    tools
      .list()
      .filter((definition) => definition.kind !== 'runtime')
      .map((definition) => [
        definition.name,
        tool({
          description: definition.description,
          inputSchema: definition.inputSchema as ZodTypeAny,
          execute: async (input: unknown) => {
            const result = await gateway.execute(
              {
                id: crypto.randomUUID(),
                tool: definition.name,
                version: definition.version,
                args: input,
              },
              { document: activeDocument },
            )
            if (result.data?.document) {
              activeDocument = result.data.document
            }
            return result
          },
        }),
      ]),
  )

  const result = streamText({
    model,
    system: [
      'You are Pooka, an assistant that edits the active PageDocument.',
      'Prefer tools over prose when the user requests a page change.',
      'Never invent node IDs; use the IDs in AgentContext.',
      `AgentContext: ${JSON.stringify(context)}`,
    ].join('\n'),
    messages: await convertToModelMessages(body.messages),
    tools: aiTools,
    stopWhen: stepCountIs(5),
  })
  return result.toUIMessageStreamResponse({
    originalMessages: body.messages,
  })
}

async function createMockResponse(body: ChatRequest): Promise<Response> {
  const planned = planMockTool(readLastUserText(body.messages))
  const gateway = new ToolGateway(
    createBuiltinToolRegistry(),
    createBuiltinCapabilityRegistry(),
    createBuiltinPolicyRegistry(),
  )
  let result: ToolResult | undefined
  if (planned) {
    result = await gateway.execute(
      {
        id: crypto.randomUUID(),
        tool: planned.name,
        args: planned.args,
      },
      { document: body.document },
    )
  }

  const stream = createUIMessageStream({
    originalMessages: body.messages,
    execute({ writer }) {
      if (planned && result) {
        const toolCallId = crypto.randomUUID()
        writer.write({
          type: 'tool-input-available',
          toolCallId,
          toolName: planned.name,
          input: planned.args,
        })
        writer.write({
          type: 'tool-output-available',
          toolCallId,
          output: result,
        })
      }
      const id = crypto.randomUUID()
      const text = planned
        ? result?.ok
          ? '已通过受控 Tool 完成修改。当前未配置模型密钥，因此使用本地 MVP Agent。'
          : `Tool 执行失败：${result?.error?.message ?? '未知错误'}`
        : '当前未配置 AI 密钥。请在 .env.local 中设置 AI_API_KEY；直连模式还需要 AI_BASE_URL。'
      writer.write({ type: 'text-start', id })
      writer.write({ type: 'text-delta', id, delta: text })
      writer.write({ type: 'text-end', id })
    },
  })
  return createUIMessageStreamResponse({ stream })
}

function readLastUserText(messages: UIMessage[]): string {
  const message = [...messages].reverse().find((item) => item.role === 'user')
  return (
    message?.parts
      .filter((part) => part.type === 'text')
      .map((part) => part.text)
      .join(' ') ?? ''
  )
}

function planMockTool(
  text: string,
): { name: string; args: Record<string, unknown> } | undefined {
  if (/手机号|手机列|phone/i.test(text)) {
    return {
      name: 'table.addColumn',
      args: {
        tableId: 'table_users',
        id: `column_phone_${Date.now()}`,
        field: 'phone',
        title: '手机号',
        valueType: 'text',
      },
    }
  }
  if (/删除.*邮箱.*列|移除.*邮箱.*列/.test(text)) {
    return {
      name: 'table.removeColumn',
      args: { columnId: 'column_email' },
    }
  }
  const title = text.match(/标题(?:修改为|改为|设为)\s*["“']?(.+?)["”']?$/)?.[1]
  if (title) return { name: 'page.updateTitle', args: { title } }
  return undefined
}
