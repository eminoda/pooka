# Tool API

## 1. 定位

Tool 是 AI 唯一可以调用的业务接口。

Tool：

- 表达用户意图。
- 使用稳定、有限、强类型的参数。
- 经过 Capability 和 Policy 强制校验。
- 生成 Command。
- 返回结构化 ToolResult。

Tool 不：

- 直接修改 AST、State 或 React 状态容器。
- 暴露底层 Patch/Mutation 细节。
- 接受任意代码或任意 State Path。
- 保证“未来两年参数完全不变”；它通过版本化和兼容策略保持稳定。

## 2. Tool 类型

```ts
type ToolKind = 'design' | 'runtime' | 'query' | 'admin'
```

### Design Tool

修改 PageDocument，例如 `table.addColumn`。

### Runtime Tool

操作当前页面实例并产生 `RuntimeAction`，例如 `dialog.open`。

### Query Tool

读取精简上下文并产生 `ContextQuery`，例如 `page.describe`。

### Admin Tool

管理系统和 Plugin。普通页面 Agent 不可调用。

Tool 与内部 Operation 的映射：

| Tool 类型 | 内部 Operation |
| --- | --- |
| Design Tool | `DocumentCommand` |
| Runtime Tool | `RuntimeAction` |
| Query Tool | `ContextQuery` |
| Admin Tool | `AdminCommand` |

不使用 `QueryCommand`：Query 应保持只读语义。也不把所有 Runtime Operation 命名为 `UICommand`，因为 Runtime 同时包含 Data、Navigation 和 Feedback。

## 3. Tool Definition

```ts
interface ToolDefinition<Input, Output> {
  name: string
  version: number
  kind: ToolKind
  description: string
  inputSchema: RuntimeSchema<Input>
  outputSchema: RuntimeSchema<Output>
  requiredCapabilities: CapabilityRequirement[]
  risk: 'low' | 'medium' | 'high'
  execute(
    input: Input,
    context: ToolExecutionContext,
  ): Promise<ToolResult<Output>>
}
```

Tool 命名格式：

```text
<domain>.<action>
```

当 domain 内存在多个明确对象时可以使用：

```text
<domain>.<object>.<action>
```

名称应表达业务动作，不表达底层实现，例如使用 `table.addColumn`，不用 `ast.insertChild`。

## 4. Tool Call

```ts
interface ToolCall {
  id: string
  tool: string
  version?: number
  args: unknown
  context?: {
    documentId?: string
    runtimeId?: string
    selectedNodeId?: string
  }
}
```

示例：

```json
{
  "id": "call_01",
  "tool": "table.addColumn",
  "version": 1,
  "args": {
    "table": {
      "nodeId": "table_users"
    },
    "column": {
      "field": "phone",
      "title": "手机号",
      "valueType": "phone"
    }
  }
}
```

目标优先使用 node ID。允许语义 selector，但必须在执行前解析为唯一节点：

```ts
type NodeSelector =
  | { nodeId: string }
  | { semanticName: string; type?: string }
```

## 5. Tool Result

```ts
interface ToolResult<T = unknown> {
  ok: boolean
  data?: T
  effect?: {
    commandId: string
    transactionId?: string
    actionId?: string
    changedNodeIds?: string[]
  }
  diagnostics: Diagnostic[]
  error?: {
    code: string
    message: string
    recoverable: boolean
    suggestedTools?: string[]
  }
}
```

AI 必须根据 ToolResult 判断后续动作，不能假设 Tool 已成功。

## 6. 执行管线

```text
Tool Call
→ Tool Lookup
→ Input Schema Validation
→ Context Resolution
→ Capability Check
→ Policy Check
→ Optional User Confirmation
→ Tool Handler
→ Command Execution
→ Output Schema Validation
→ Tool Result
```

高风险操作，例如删除包含子树的容器或覆盖未保存修改，可以要求确认。

## 7. MVP Tool

### Design

```text
page.createCrud
page.createList
page.createDetail
page.createCreate
page.createEdit
page.updateTitle

node.add
node.update
node.remove
node.move

table.addColumn
table.updateColumn
table.removeColumn

form.addField
form.updateField
form.removeField

action.add
action.update

query.add
query.update

binding.add
binding.update

eventBinding.add
eventBinding.update
```

Table Tool 以 `table-column` Node 为目标：

- `table.addColumn` 生成 `node.add`，把新的 TableColumn 插入 DataTable children。
- `table.updateColumn` 生成 `node.props.update`，目标为稳定 column node ID。
- `table.removeColumn` 生成 `node.remove`。
- 列顺序调整使用 `node.move`，不整体替换 columns 数组。

### Runtime

```text
dialog.open
dialog.close
form.submit
form.reset
data.refresh
navigation.go
```

### Query

```text
page.describe
node.describe
form.readValues
runtime.describe
```

### Admin

```text
plugin.install
plugin.enable
plugin.disable
```

Admin Tool 不进入普通 Agent 的 availableTools。

## 8. 不应作为公开 Tool 的操作

以下操作只属于 Kernel 内部：

```text
state.set
state.merge
patch.addNode
patch.updateProps
plugin.register
```

原因是它们缺少足够的业务语义，容易绕过能力边界。

例如 AI 应调用：

```text
dialog.open(dialogId)
```

而不是：

```text
state.set("ui.dialogs.x.open", true)
```

## 9. Tool 组合

复杂需求可以：

- 由一个高层 Tool 生成一个原子事务。
- 或由 Agent 依次调用多个 Tool。

`page.createCrud` 应生成一个原子 DocumentTransaction，避免创建到一半失败。

跨设计态和运行态的操作不能放在同一个事务中。例如“新增按钮并立即点击”应拆为 Design Tool 和 Runtime Tool。

## 10. 兼容策略

- Tool Definition 有显式版本。
- 同一 major version 内新增可选字段。
- 删除字段或改变语义必须升级 major version。
- Agent 默认获得当前推荐版本。
- 旧 Tool Handler 可以在迁移窗口内继续运行。
