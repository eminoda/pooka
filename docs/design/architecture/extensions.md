# Node、Capability、Feature 与 Plugin

## 1. 核心模型

扩展系统使用四个不同概念：

```text
Node        = 页面中“它是什么”
Feature     = 某个 Node 实例“它会什么”
Plugin      = 系统“从哪里获得新的定义”
Capability  = 当前调用者在当前上下文“能不能使用”
```

例如：

```text
DataTable                Node
table.pagination         Feature
@pooka/table-advanced    Plugin
table.pagination.enable  Capability
```

它们不能混为一个 boolean Registry，也不能都变成 Node props。

## 2. Node

Node 表达稳定的页面结构语义，例如：

```text
Page
Stack
Grid
DataTable
TableColumn
Form
Dialog
Chart
```

Node 的核心 Props 只包含“缺少它就无法表达该组件本质”的配置。

例如 DataTable 核心：

```ts
interface DataTableProps {
  queryId: string
  rowKey: string
}

interface TableColumnProps {
  field: string
  title: string
  valueType: string
}
```

`TableColumn` 是 `DataTable` 的 AST 子节点，不是 `DataTableProps.columns` 中的值对象：

```text
DataTable
├─ TableColumn
├─ TableColumn
└─ TableColumn
```

这样每一列都拥有稳定 Node ID，可以被 Tool 和 Patch 精确增加、修改、删除、移动，并能独立挂载列级 Feature。

分页、选择、导出等能力不能继续平铺为：

```ts
interface BadDataTableProps {
  pagination: boolean
  pageSize: number
  selection: boolean
  selectionMode: 'single' | 'multiple'
  export: boolean
  // 持续膨胀
}
```

也不能为能力组合创建：

```text
PagedTable
SelectableTable
PagedSelectableTable
ExportablePagedSelectableTable
```

能力组合由 Feature 负责。

## 3. Node Definition

Node Definition 除了 Props 和父子关系，还必须声明可扩展表面：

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

  coreEvents: EventDefinition[]
  validate(context: NodeValidationContext<Props>): Diagnostic[]
  migrations: NodeMigration[]
}
```

Renderer Slot 是 Feature 唯一可以增加 UI 的位置。DataTable 可以定义：

```text
toolbar.start
toolbar.end
content.before
content
content.after
footer
```

Feature 不能任意替换整个 Node Renderer。

## 4. Capability

Capability 回答“当前调用者在当前上下文能不能做这件事”：

```ts
interface CapabilityDefinition {
  id: string
  version: number
  description: string
  evaluate(context: CapabilityContext): CapabilityDecision
}

interface CapabilityDecision {
  allowed: boolean
  constraints?: Record<string, unknown>
  reason?: string
}
```

Capability 可以考虑：

- Tool。
- Actor 和 Role。
- Document。
- 目标 Node 类型。
- 当前 Feature。
- Plugin 是否安装。
- 产品版本或租户配置。

Tool Handler 必须遵守 Capability 返回的约束，不能只判断 `allowed`。

## 5. Policy

Capability 描述产品能力，Policy 描述安全和组织规则：

- Capability：系统支持删除列。
- Policy：当前角色不能删除主键列。

调用必须同时满足 Capability 和 Policy。

## 6. Feature Instance

Feature 是附加到某个 Node 实例的声明式能力：

```ts
interface FeatureInstance<Config = unknown> {
  type: string
  version: number
  config: Config
}
```

DataTable 示例：

```json
{
  "id": "table_users",
  "type": "data-table",
  "version": 1,
  "props": {
    "queryId": "query_users",
    "rowKey": "id"
  },
  "children": [
    {
      "id": "column_name",
      "type": "table-column",
      "version": 1,
      "props": {
        "field": "name",
        "title": "姓名",
        "valueType": "text"
      }
    }
  ],
  "features": [
    {
      "type": "table.pagination",
      "version": 1,
      "config": {
        "mode": "server",
        "defaultPageSize": 20,
        "pageSizeOptions": [10, 20, 50]
      }
    },
    {
      "type": "table.selection",
      "version": 1,
      "config": {
        "mode": "multiple"
      }
    }
  ]
}
```

Feature 不消灭配置复杂度，而是把复杂度按能力拆分，使每项能力可以独立校验、迁移、测试和授权。

## 7. Feature Definition

```ts
interface FeatureDefinition<Config = unknown> {
  type: string
  version: number
  targets: string[]
  configSchema: RuntimeSchema<Config>

  dependencies?: FeatureRequirement[]
  conflicts?: FeatureConflict[]
  requiredCapabilities?: string[]

  contributes: FeatureContributions
  validate(context: FeatureValidationContext<Config>): Diagnostic[]
  migrations: FeatureMigration[]
}

interface FeatureContributions {
  events?: EventDefinition[]
  actions?: RuntimeActionDefinition[]
  tools?: ToolDefinition[]
  runtime?: RuntimeContribution
  query?: QueryContribution
  renderer?: RendererContribution[]
}
```

Feature 可以贡献：

- Config Schema。
- Runtime State Scope 和 Mutation。
- UI Event。
- Runtime Action。
- Query 参数或结果映射。
- Renderer Slot 内容。
- 操作该 Feature 的 Tool。
- Capability 要求。

Feature 不得：

- 获得整个 Document Store 或 Runtime Store 的写权限。
- 任意替换 Node Renderer。
- 在 Renderer 中直接发送网络请求。
- 向 PageDocument 写入函数。
- 绕过 Tool 和 Transaction 修改 Feature 实例。

## 8. Renderer Contribution

```ts
interface RendererContribution {
  target: string
  slot: string
  component: string
  order?: number
  when?: BooleanExpression
}
```

示例：

```text
table.filter            → toolbar.start
table.columnVisibility  → toolbar.end
table.export            → toolbar.end
table.pagination        → footer
```

多个 Feature 注入同一 Slot 时：

1. 按 `order` 排序。
2. 相同 order 按 Feature type 稳定排序。
3. 不允许依赖注册先后顺序。

如果 Feature 声明了目标 Node 不存在的 Slot，文档校验失败，Renderer 不能静默忽略。

## 9. 完整示例：分页 Feature

```ts
const paginationFeature: FeatureDefinition<PaginationConfig> = {
  type: 'table.pagination',
  version: 1,
  targets: ['data-table'],
  configSchema: paginationConfigSchema,

  dependencies: [
    { kind: 'node-resource', resource: 'query' },
  ],

  requiredCapabilities: [
    'table.pagination.enable',
  ],

  contributes: {
    events: [
      { type: 'table.pageChange' },
      { type: 'table.pageSizeChange' },
    ],
    actions: [
      { type: 'table.pagination.setPage' },
      { type: 'table.pagination.setPageSize' },
    ],
    runtime: {
      scope: 'table.pagination',
      initialState: {
        pageIndex: 0,
        pageSize: 20,
      },
    },
    query: {
      parameters: [
        { name: 'page', source: 'pageIndex' },
        { name: 'pageSize', source: 'pageSize' },
      ],
    },
    renderer: [
      {
        target: 'data-table',
        slot: 'footer',
        component: 'TablePagination',
        order: 100,
      },
    ],
  },

  validate: validatePaginationFeature,
  migrations: [],
}
```

它形成一条完整能力链：

```text
TablePagination UI
→ table.pageChange UI Event
→ table.pagination.setPage Runtime Action
→ Runtime Mutation
→ Query 参数重新计算
→ TanStack Query 重新取数
→ DataTable 更新
```

Feature 不只是 Renderer 装饰。

## 10. 依赖与冲突

依赖示例：

```text
table.pagination(server) → Query Resource
table.bulkActions        → table.selection
table.export(selected)   → table.selection
```

冲突示例：

```text
table.pagination(client) ↔ table.virtualization.remote
table.singleSelection    ↔ table.multipleSelection
```

安装或修改 Feature 时必须校验：

- 目标 Node 是否支持。
- Config 是否符合 Schema。
- 依赖是否存在且版本兼容。
- 是否与已有 Feature 冲突。
- 所需 Capability 是否可用。
- Renderer Adapter 和 Slot 是否存在。
- Runtime、Action 和 Query Contribution 是否已经注册。

缺少依赖时，Tool 可以在同一事务中自动补齐安全依赖，或返回可恢复错误并建议对应 Tool。

存在冲突时必须拒绝或请求用户确认替换，不能在 Renderer 阶段才处理。

## 11. AI 如何操作 Feature

AI 不能直接编辑 `features` 数组，而是调用业务 Tool：

```text
table.enablePagination
table.configurePagination
table.disablePagination

table.enableSelection
table.configureSelection
table.disableSelection
```

示例：

```json
{
  "tool": "table.enablePagination",
  "args": {
    "table": {
      "nodeId": "table_users"
    },
    "mode": "server",
    "defaultPageSize": 20
  }
}
```

Tool Gateway 执行：

```text
resolve DataTable
→ resolve Feature Definition
→ check Capability and Policy
→ validate dependencies and conflicts
→ validate Config
→ create feature.add PatchOperation
→ commit DocumentTransaction
```

内部 Operation：

```ts
{
  op: 'feature.add',
  nodeId: 'table_users',
  feature: {
    type: 'table.pagination',
    version: 1,
    config: {
      mode: 'server',
      defaultPageSize: 20,
      pageSizeOptions: [10, 20, 50],
    },
  },
}
```

## 12. 什么时候使用 Feature

如果能力加入后，Node 的结构语义仍然不变，应优先使用 Feature：

```text
DataTable + Pagination
DataTable + Selection
DataTable + Sorting
DataTable + Filter
DataTable + Export
DataTable + Column Visibility
DataTable + Row Actions
```

Feature 适合：

- 可选能力。
- 可独立启用和配置。
- 可组合。
- 能通过 Node 已声明的 Slot、Event 和 Runtime 扩展面实现。

## 13. 什么时候创建新 Node

当结构语义或交互模型发生根本变化时创建新 Node：

```text
Tree
Calendar
Kanban
Chart
Form
Descriptions
DataTable
EditableGrid
```

简单单元格编辑可以是 `table.inlineEdit` Feature；如果具备新增临时行、批量提交、复杂校验、复制粘贴和独立 Undo/Redo，它已经是不同交互模型，应创建 `EditableGrid` Node。

判断问题：

1. 移除该能力后，它是否仍然是同一种 Node？
2. 能否只通过现有 Slot、Event、Action 和 Runtime 扩展面完成？
3. 是否需要替换核心数据模型或主要交互方式？

前两项为“是”且第三项为“否”时通常适合 Feature。

`TableColumn` 虽然只能存在于 `DataTable` 下，仍然是独立 Node，因为它需要稳定身份、顺序、独立 Patch 和列级扩展。它不是为了能力组合而创建的新 Table 类型。

## 14. Plugin

Plugin 是定义的安装和发布载体：

```ts
interface PluginManifest {
  id: string
  version: string
  engine: {
    pooka: string
  }
  contributes: {
    nodes?: string[]
    features?: string[]
    actions?: string[]
    tools?: string[]
    renderers?: string[]
  }
  permissions: PluginPermission[]
}
```

例如 Chart Plugin：

```text
@pooka/plugin-chart
├─ chart                         Node
├─ chart.legend                  Feature
├─ chart.zoom                    Feature
├─ chart.export                  Feature
├─ chart.create                  Tool
├─ chart.setSeries               Tool
├─ chart.highlight               Runtime Action
└─ react.chart                   Renderer Adapter
```

安装 Plugin 只表示这些定义对系统可用，不会自动修改已有文档。具体 Node 或 Feature 仍需通过 Tool 和 DocumentTransaction 加入 PageDocument。

## 15. Plugin 安装与权限

安装流程：

```text
read manifest
→ verify compatibility
→ verify signature/source policy
→ review permissions
→ register definitions
→ run compatibility validation
→ enable
```

权限粒度：

```text
document.node.register
document.feature.register
runtime.action.register
tool.register.design
tool.register.runtime
renderer.react.register
network.datasource.use
```

Plugin 默认没有网络、文件系统、Secret 或任意 Store 访问权限。

## 16. Registry

Registry 只负责定义发现和版本解析，不执行业务：

```ts
interface Registry<T> {
  register(definition: T): void
  resolve(id: string, version?: number): T | undefined
  list(filter?: RegistryFilter): T[]
}
```

Registry 修改属于系统级 Admin 操作，不是普通页面 Tool。

## 17. MVP 边界

MVP 实现：

- 内置 Node Registry。
- 内置 Feature Registry。
- Feature Config 校验。
- Feature 依赖和冲突校验。
- Renderer Slot 组合。
- Tool 驱动的 Feature 添加、配置和删除。
- `table.pagination`。
- `table.sorting`。
- `table.filter`。
- `table.rowActions`。

MVP 暂不实现：

- 动态下载外部 Plugin。
- 第三方 Plugin 沙箱。
- Plugin 市场。
- Plugin 热更新。
- Feature 自动协商复杂依赖图。

内置 Feature 与未来外部 Plugin 使用同一份定义协议，避免后续重写扩展模型。
