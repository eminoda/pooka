import { resolveAgentContext } from '@pooka/agent-core'
import {
  createBuiltinCapabilityRegistry,
  createBuiltinPolicyRegistry,
} from '@pooka/capability-core'
import type { PageDocument, ToolResult } from '@pooka/protocol'
import {
  createBuiltinToolRegistry,
  ToolGateway,
} from '@pooka/tool-core'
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
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as ChatRequest
  const tools = createBuiltinToolRegistry()
  const context = resolveAgentContext({
    document: body.document,
    tools: tools.list(),
  })

  if (!process.env.AI_GATEWAY_API_KEY) {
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
    model: process.env.AI_MODEL ?? 'openai/gpt-4.1-mini',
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
        : '当前未配置 AI_GATEWAY_API_KEY。你仍可试试“添加手机号列”或“标题修改为客户管理”，验证完整 Tool 流程。'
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
  const title = text.match(/标题(?:修改为|改为|设为)\s*[“"']?(.+?)[”"']?$/)?.[1]
  if (title) return { name: 'page.updateTitle', args: { title } }
  return undefined
}
