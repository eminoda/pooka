# Pooka 总体架构

## 1. 架构目标

Pooka 的核心不是 JSON Renderer，而是一套让 AI 安全修改和运行页面的协议。

系统需要同时保证：

- AI 调用面足够小且稳定。
- 文档修改可预测、可审计、可撤销。
- 页面运行时具备明确的数据流。
- 扩展机制不会绕过内核。
- React 是首个 Renderer，Next.js 是首个产品壳，但二者都不是核心协议的一部分。

## 2. 分层职责

### 2.1 Agent Layer

负责理解用户意图和选择 Tool，不负责执行页面变更。

输入：

- 用户请求。
- 当前选择。
- Page Summary。
- 可调用 Tool 及其输入 Schema。
- Capability 约束摘要。

输出：

- 一个或多个 Tool Call。

### 2.2 Context Resolver

AI 不读取完整 PageDocument。Context Resolver 生成最小必要上下文：

```ts
interface AgentContext {
  document: DocumentSummary
  selection?: SelectionContext
  availableTools: ToolSummary[]
  recentResults: ToolResult[]
}
```

节点摘要应包含稳定 ID、语义名称、节点类型、关键属性和父子路径，但省略与当前任务无关的详细配置。

### 2.3 Tool Gateway

Tool Gateway 是所有 AI 调用的入口，执行顺序不可跳过：

```text
resolve tool
→ validate arguments
→ resolve target
→ enforce capability and policy
→ execute handler
→ validate result
→ return ToolResult
```

Tool Handler 只能生成 Command，不能直接写内部 Store。

### 2.4 Kernel

Kernel 包含两条互不混淆的执行通道：

- Document Transaction Engine：修改持久化设计文档。
- Runtime Action Engine：处理当前页面实例的交互。

Kernel 还负责：

- Validation Pipeline。
- History。
- Diagnostics。
- ID 生成。
- 引用完整性。

### 2.5 Renderer

Renderer 消费 PageDocument 和 Runtime View Model，生成 UI。

Renderer 只能：

- 把节点映射到组件。
- 把 Binding 解析为组件输入。
- 把组件事件转换为标准 UI Event。

Renderer 不能：

- 自行执行未声明的业务请求。
- 直接修改 PageDocument。
- 绕过 Runtime Action Engine 修改共享状态。

Next.js 不能：

- 成为 `document-core`、`runtime-core`、`capability-core` 或 `tool-core` 的依赖。
- 用 Server Action 代替 Tool、Command 或 Transaction 协议。
- 在 Route Handler 中隐藏核心业务规则。
- 将 AI SDK 类型作为 Pooka 的持久化协议。

## 3. Operation 分类

```ts
type PookaOperation =
  | DocumentCommand
  | RuntimeAction
  | ContextQuery
  | AdminCommand
```

`Command` 只用于表示具有修改意图的操作，因此不把只读 `ContextQuery` 归入 `Command` 总类型。

### DocumentCommand

产生 DocumentTransaction，例如增加列、修改字段、创建页面。

### RuntimeAction

执行页面运行行为，例如打开弹窗、提交表单、刷新查询、导航和提示。

### ContextQuery

只读，不产生持久修改，例如查询页面摘要或获取当前字段值。使用 `ContextQuery` 避免 `QueryCommand` 的读写语义冲突，也避免与 TanStack Query 混淆。

### AdminCommand

修改系统级配置，例如安装 Plugin。不能暴露给普通页面 Agent。

## 4. 数据所有权

| 数据 | 所有者 | 生命周期 | 修改入口 |
| --- | --- | --- | --- |
| 页面结构与配置 | PageDocument | 持久化 | DocumentTransaction |
| UI 临时状态 | RuntimeState | 页面实例 | RuntimeMutation |
| 表单草稿 | RuntimeState.forms | 页面实例 | Form Action |
| 接口数据与请求状态 | QueryCache | 按 Query 策略 | Data Action |
| AI 对话上下文 | Agent Runtime | 会话 | Agent Runtime |
| Plugin 安装状态 | Admin Registry | 系统级 | Admin Command |
| MVP 文档与会话文件 | FileSystemStorageAdapter | 本地开发实例 | StorageAdapter |

## 5. 失败边界

所有公开操作返回统一结果：

```ts
interface OperationResult<T = unknown> {
  ok: boolean
  data?: T
  diagnostics: Diagnostic[]
  error?: OperationError
}

interface OperationError {
  code: string
  message: string
  recoverable: boolean
  details?: Record<string, unknown>
}
```

建议错误码前缀：

- `TOOL_*`：Tool 查找或参数错误。
- `CAPABILITY_*`：能力或权限拒绝。
- `DOCUMENT_*`：文档和事务错误。
- `RUNTIME_*`：运行时错误。
- `DATA_*`：数据源错误。
- `PLUGIN_*`：扩展错误。

错误信息必须能指导 AI 下一步，而不是只返回异常字符串。

## 6. 安全边界

- 所有外部输入都通过 Runtime Schema 校验。
- Expression 只能使用受限表达式 AST，不能执行任意 JS。
- DataSource 必须经过 URL、Method、Header 和权限策略检查。
- 敏感值只允许通过 Secret Reference 引用，不能写入 PageDocument。
- Plugin 只能使用明确声明的扩展点。
- Tool 和 Action 执行应支持审计日志。

## 7. 可观测性

一次用户修改应具备关联 ID：

```text
conversationId
→ toolCallId
→ commandId
→ transactionId/actionId
→ diagnostics
```

Playground 至少展示：

- AI 收到的 Context Projection。
- Tool Call 参数。
- Capability 决策。
- 事务 Patch。
- 修改前后文档摘要。
- Renderer 和 Runtime 错误。

## 8. 架构决策

### 当前决定

- 使用树形 AST 表达页面结构。
- 使用稳定 node ID，而不是数组下标定位节点。
- 所有文档写入统一走事务。
- React 作为首个 Renderer。
- Next.js App Router 作为首个产品应用和服务端入口。
- Vercel AI SDK 只通过 Adapter 接入。
- UnoCSS 作为全项目 Utility CSS 引擎。
- MVP 使用服务端文件系统临时存储。
- 服务端状态交给 Query 层。

### 延后决定

- 是否采用 CRDT 支持实时协作。
- Vue 或其他 Renderer。
- Plugin 沙箱隔离的具体技术。
- 完整表达式语言。
- 云端文档存储实现。
- Authentication、Database、Observability 与 Error Tracking。
