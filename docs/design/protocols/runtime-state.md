# Runtime State 与 Mutation

## 1. 定位

RuntimeState 保存当前页面实例的临时状态：

```ts
interface RuntimeState {
  ui: UIState
  session: SessionState
  forms: Record<string, FormRuntimeState>
  selections: Record<string, SelectionState>
  transient: TransientState
}
```

RuntimeState 不保存：

- PageDocument 中已经存在的节点配置。
- QueryCache 中的接口数据、loading 和 error。
- 系统级 Plugin 配置。
- Secret。

## 2. 修改规则

- 外部 Tool 不能直接调用 Mutation。
- React 组件不能直接修改共享 RuntimeState。
- Action Handler 是 Mutation 的主要调用者。
- 所有 Mutation 都必须通过 Runtime Store 执行。
- Store 对 Renderer 暴露只读状态和明确 Action。

## 3. State Scope

Mutation 不接受任意字符串路径。状态范围必须显式建模：

```ts
type RuntimeMutation =
  | DialogSetOpenMutation
  | FormSetValueMutation
  | FormSetErrorsMutation
  | SelectionReplaceMutation
  | SessionSetMutation
  | TransientSetMutation
```

示例：

```ts
interface DialogSetOpenMutation {
  type: 'dialog.setOpen'
  dialogId: string
  open: boolean
}

interface FormSetValueMutation {
  type: 'form.setValue'
  formId: string
  fieldId: string
  value: unknown
}

interface SelectionReplaceMutation {
  type: 'selection.replace'
  ownerNodeId: string
  entityIds: string[]
}
```

这比以下通用接口更安全：

```ts
// 禁止作为公共协议
{
  type: 'set',
  path: 'ui.dialogs.userEdit',
  value: true,
}
```

## 4. Form State

```ts
interface FormRuntimeState {
  values: Record<string, unknown>
  initialValues: Record<string, unknown>
  errors: Record<string, string[]>
  touched: string[]
  dirty: boolean
  submitting: boolean
}
```

字段值使用稳定 field ID，不依赖数组位置。

## 5. Selection State

```ts
interface SelectionState {
  entityIds: string[]
  anchorEntityId?: string
}
```

Selection 保存实体 ID，不保存整行对象，避免与 QueryCache 产生重复数据。

## 6. Session 与 Transient

`session` 保存当前 runtime 需要、但不属于具体组件的短期上下文，例如当前租户或当前工作区引用。

`transient` 保存短生命周期反馈，例如 toast 队列。它不应被持久化。

## 7. Mutation Result

```ts
interface MutationResult {
  changed: boolean
  affectedScopes: string[]
  diagnostics: Diagnostic[]
}
```

Mutation 必须是同步、确定性的纯状态变更。网络请求、导航和 toast 调度属于 Effect/Action，不属于 Mutation。

## 8. React 集成

React Renderer 通过 Runtime Adapter 使用状态：

- 状态对组件只读。
- 组件通过显式 callback 上报标准 UI Event。
- Adapter 将 UI Event 交给 Action Runner。
- Action Runner 执行 Mutation。
- 派生数据通过 selector 计算，而不是复制 State。
- React Context 只用于注入稳定 Runtime 接口，不作为通用高频状态仓库。
- Server Component 不持有浏览器 RuntimeState。

Runtime Core 不依赖 React、Next.js、Zustand 或具体响应式实现。React Adapter 可以使用 `useSyncExternalStore` 包装 Runtime Store。Zustand 仅用于编辑器面板布局、当前选择等产品 UI 状态，不能作为 PageDocument 或 RuntimeState 的持久模型。
