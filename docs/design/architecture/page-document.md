# PageDocument 与事务规范

## 1. PageDocument

```ts
interface PageDocument {
  documentId: string
  schemaVersion: string
  revision: number
  root: ASTNode
  dataSources: DataSourceDefinition[]
  queries: QueryDefinition[]
  bindings: BindingDefinition[]
  actions: RuntimeActionDefinition[]
  eventBindings: EventBinding[]
  metadata: DocumentMetadata
}
```

约束：

- `documentId` 创建后不可变化。
- `revision` 每次成功提交事务后递增。
- `schemaVersion` 用于整个文档格式迁移。
- 所有引用都使用稳定 ID。
- PageDocument 必须可以 JSON 序列化。
- PageDocument 中不得包含函数、React Element、Next.js Request、AI SDK 消息对象、请求缓存或 Secret 明文。

顶层资源使用独立 Registry 保存，节点通过稳定 ID 引用它们。Query、Binding、Action 和 Event Binding 不应隐藏在组件 props 中。

## 2. AST Node

```ts
interface ASTNode<Props = unknown> {
  id: string
  type: string
  version: number
  props: Props
  features?: FeatureInstance[]
  children?: ASTNode[]
}
```

不在节点中保存 `parentId`，避免父子关系出现双份真相。Tree Index 可以在加载时派生：

```ts
interface TreeIndexEntry {
  node: ASTNode
  parentId?: string
  childIndex: number
  path: string[]
}
```

## 3. Node Definition Registry

```ts
interface NodeDefinition<Props = unknown> {
  type: string
  version: number
  propsSchema: RuntimeSchema<Props>
  createDefaultProps(): Props
  allowedParents: NodeConstraint
  allowedChildren: NodeConstraint
  supportedFeatures: string[]
  rendererSlots: RendererSlotDefinition[]
  validate(context: NodeValidationContext<Props>): Diagnostic[]
  migrations: NodeMigration[]
}
```

Registry 是 AST 合法性的来源，不允许 Renderer 私自接受未注册节点。

Node、Feature、Tool 等独立版本化定义，其自身版本字段统一使用 `version`。`currentVersion` 只允许作为 Registry 查询结果或迁移工具的派生字段，不写入公开 Definition。

Node Core Props 只保留节点的必要结构语义。分页、选择、导出等可选能力通过 `FeatureInstance` 表达，不能平铺进 DataTable Props。

DataTable 的列统一使用 `table-column` AST 子节点，不使用 `DataTableProps.columns`：

```text
DataTable
├─ TableColumn
├─ TableColumn
└─ TableColumn
```

约束：

- `table-column` 只能作为 `data-table` 的直接子节点。
- Column 顺序由 `children` 顺序决定。
- 每个 Column 具有稳定 Node ID。
- `field` 在同一个 DataTable 内必须唯一。
- 增删改列通过 Node PatchOperation 完成。

## 4. Patch Operation

MVP 支持：

```ts
type PatchOperation =
  | AddNodeOperation
  | RemoveNodeOperation
  | MoveNodeOperation
  | ReplaceNodeOperation
  | UpdateNodePropsOperation
  | AddFeatureOperation
  | UpdateFeatureOperation
  | RemoveFeatureOperation
  | AddResourceOperation
  | UpdateResourceOperation
  | RemoveResourceOperation
```

示例：

```ts
interface AddNodeOperation {
  op: 'node.add'
  parentId: string
  index?: number
  node: ASTNode
}

interface UpdateNodePropsOperation {
  op: 'node.props.update'
  nodeId: string
  changes: Record<string, unknown>
  unset?: string[]
}

interface RemoveNodeOperation {
  op: 'node.remove'
  nodeId: string
  expectedParentId?: string
}
```

禁止使用 `"after:last"` 等含糊字符串。插入位置使用明确的 `parentId + index`，未提供 index 时追加到末尾。

## 5. Document Transaction

```ts
interface DocumentTransaction {
  id: string
  baseRevision: number
  operations: PatchOperation[]
  metadata: TransactionMetadata
}

interface TransactionMetadata {
  source: 'ai' | 'user' | 'system' | 'migration'
  toolCallId?: string
  actorId?: string
  reason?: string
  createdAt: string
}
```

执行阶段：

```text
1. 校验事务格式
2. 校验 baseRevision
3. 在文档副本上按顺序执行 operation
4. 重建 Tree Index 和 Reference Index
5. 执行节点、Feature、Binding、Action 完整校验
6. 生成 inverse transaction
7. 原子提交并增加 revision
8. 记录 history
```

任何阶段失败都不允许部分提交。

## 6. Transaction Result

```ts
interface TransactionResult {
  transactionId: string
  previousRevision: number
  revision: number
  changedNodeIds: string[]
  changedResourceIds: string[]
  inverseTransactionId?: string
  diagnostics: Diagnostic[]
}
```

## 7. Undo 与 Redo

- Undo 执行系统生成的 inverse transaction。
- Redo 重新执行原始事务语义，不直接回退 revision 数字。
- 历史记录至少保存 actor、来源、原因、时间、操作和 inverse。
- 外部副作用不属于 Document Undo 范围。

## 8. 引用完整性

以下资源可以引用 node、action、binding 或 data source：

- Binding。
- Query。
- Action 参数。
- Event Handler。
- Feature Config。

删除节点或资源前必须：

1. 查找所有引用。
2. 根据 Tool 语义选择拒绝删除或在同一事务中清理引用。
3. 禁止产生悬空引用。

## 9. ID 规则

- ID 由 Kernel 生成，AI 不负责保证唯一性。
- ID 在文档生命周期内稳定。
- 语义名称和 ID 分离。
- Tool 可以使用语义 selector，但进入事务前必须解析为唯一 ID。
- selector 匹配多个目标时必须返回歧义错误，不能猜测。

## 10. 版本与迁移

分为两级版本：

- `PageDocument.schemaVersion`：文档整体协议版本。
- `ASTNode.version` / `FeatureInstance.version`：具体类型版本。

迁移要求：

- 迁移函数必须确定性和可重复测试。
- 迁移不依赖 Renderer 或网络。
- 每次只跨一个已知版本。
- 迁移后必须运行完整校验。
- 无法迁移时保留原文档并返回诊断，不能静默丢字段。

## 11. 校验级别

```ts
type DiagnosticSeverity = 'info' | 'warning' | 'error'
```

- Schema Validation：字段类型和必填项。
- Structural Validation：父子关系和节点数量。
- Reference Validation：引用目标存在且类型匹配。
- Capability Validation：当前系统支持该节点或 Feature。
- Semantic Validation：例如同一个 DataTable 下 TableColumn 的 field 不可重复。
- Extension Validation：Feature 的目标、Slot、依赖、冲突及 Contribution 均有效。

只有 `error` 会阻止事务提交。
