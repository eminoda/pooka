# Runtime、Event、Action 与 Data

## 1. 运行时职责

Runtime 负责已经创建好的页面如何交互，不负责改变页面设计。

```text
Component Event
→ UI Event
→ Event Handler
→ Runtime Action
→ Effect / Mutation
→ RuntimeState or QueryCache
```

## 2. UI Event

Renderer 把框架事件转换为标准事件：

```ts
interface UIEvent<Payload = unknown> {
  id: string
  type: string
  sourceNodeId: string
  runtimeId: string
  payload: Payload
  occurredAt: string
}
```

示例事件：

```text
button.click
form.change
form.submit
table.rowSelect
table.pageChange
dialog.closeRequest
```

组件只负责上报事实，不自行决定业务流程。

## 3. Runtime Action Definition

Runtime Action 存储在 PageDocument 中，是可序列化的运行时行为：

```ts
interface RuntimeActionDefinition {
  id: string
  type: string
  version: number
  input?: Record<string, ValueExpression>
  onSuccess?: string[]
  onError?: string[]
}
```

MVP Action：

```text
runtime.dialog.open
runtime.dialog.close
runtime.form.validate
runtime.form.reset
data.query
data.command
data.invalidate
navigation.go
feedback.toast
```

Runtime Action 只能使用注册过的 Action Handler。

Runtime Action 可以进一步分类：

```ts
type RuntimeActionKind =
  | 'ui'
  | 'data'
  | 'navigation'
  | 'feedback'
```

`RuntimeAction` 是总称，不能统一命名为 `UICommand`，因为取数、提交、导航和反馈不只是 UI 状态变化。

## 4. Event Binding

```ts
interface EventBinding {
  id: string
  sourceNodeId: string
  event: string
  actions: string[]
  when?: BooleanExpression
}
```

Event Binding 作为 PageDocument 顶层资源保存，不能把事件处理函数或任意代码写进节点 props。

示例流程：

```text
SaveButton.click
→ form.validate
→ data.command(createUser)
→ data.invalidate(usersQuery)
→ dialog.close(userCreateDialog)
→ feedback.toast(success)
```

Action Runner 负责顺序、失败分支、取消和诊断。

Feature 可以贡献新的 UI Event、Runtime Action、Runtime State Scope 和 Query 参数映射，但必须通过 Registry 注册，不能在 Renderer 中临时创建未声明行为。

## 5. Expression

表达式必须是受限、可校验的结构，不使用字符串 JavaScript：

```ts
type ValueExpression =
  | { kind: 'literal'; value: unknown }
  | { kind: 'state'; path: RuntimePath }
  | { kind: 'event'; path: string[] }
  | { kind: 'query'; queryId: string; path?: string[] }
  | { kind: 'context'; key: string }
```

MVP 不提供通用算术或函数调用。需要条件时只实现有限比较操作，并通过 Schema 校验左右值类型。

## 6. DataSource

```ts
interface DataSourceDefinition {
  id: string
  type: 'http'
  config: HttpDataSourceConfig
}

interface HttpDataSourceConfig {
  baseUrlRef: string
  headers?: Record<string, SecretOrExpression>
  policyId: string
}
```

具体 Query/Data Command 定义请求：

```ts
interface QueryDefinition {
  id: string
  dataSourceId: string
  method: 'GET'
  path: string
  params?: Record<string, ValueExpression>
  cache?: QueryCachePolicy
}
```

设计约束：

- Secret 使用引用，不进入 PageDocument。
- URL 和 Header 必须经过 Policy。
- Query 负责 cache、loading、error、retry 和 stale 状态。
- RuntimeState 不复制 Query 结果。

这里的 Query 指服务端数据查询，由 TanStack Query 管理。它与 Agent 用来读取页面摘要的 `ContextQuery` 是两个不同概念。

## 7. Binding

Binding 把文档资源映射到节点输入：

```ts
interface BindingDefinition {
  id: string
  target: {
    nodeId: string
    prop: string
  }
  source: ValueExpression
  transform?: RegisteredTransform
}
```

Transform 必须注册、可测试、无副作用，不能包含任意函数代码。

## 8. Action 执行结果

```ts
interface ActionResult {
  actionId: string
  status: 'success' | 'failed' | 'cancelled'
  output?: unknown
  diagnostics: Diagnostic[]
}
```

Action 链遇到失败时默认停止，并进入 `onError` 分支。并行、重试和补偿机制不属于 MVP。

## 9. 生命周期

```text
create runtime
→ load and validate PageDocument
→ create RuntimeState
→ initialize queries required by visible nodes
→ render
→ process events/actions
→ dispose effects and subscriptions
```

每个 runtime 都有唯一 `runtimeId`。同一 PageDocument 可以同时创建多个互不影响的 runtime。
