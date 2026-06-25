import {
  createBuiltinCapabilityRegistry,
  createBuiltinPolicyRegistry,
} from '@pooka/capability-core'
import type { PageDocument } from '@pooka/protocol'
import {
  createBuiltinToolRegistry,
  ToolGateway,
} from '@pooka/tool-core'

interface ExecuteToolRequest {
  tool: string
  args: unknown
  document: PageDocument
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as ExecuteToolRequest
  const gateway = new ToolGateway(
    createBuiltinToolRegistry(),
    createBuiltinCapabilityRegistry(),
    createBuiltinPolicyRegistry(),
  )
  const result = await gateway.execute(
    {
      id: crypto.randomUUID(),
      tool: body.tool,
      args: body.args,
    },
    {
      document: body.document,
      confirmed: true,
    },
  )
  return Response.json(result, { status: result.ok ? 200 : 400 })
}
