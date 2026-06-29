# Pooka 产品 Roadmap

本文档是 Pooka 后续执行的任务总表。

Pooka 的定位不是再造一个 amis JSON Renderer，也不是逐项复刻 amis schema。

Pooka 吸收 amis “配置化表达后管页面”的产品经验，但核心目标是建立一套 AI 原生的后管页面编排协议：让 AI 在受控上下文中调用 Tool，生成稳定的 `PageDocument`，再由客户端渲染。

```text
User Intent
→ Agent Layer
→ Context Resolver
→ Tool Gateway
→ Kernel / DocumentTransaction
→ PageDocument
→ Runtime / Renderer
```

默认架构边界不变：

- `PageDocument` 是设计态真相。
- `RuntimeState` / QueryCache 是运行态真相。
- AI 只能通过 Tool Gateway 修改系统。
- Renderer 只能消费协议，不发明业务规则。
- 所有可持久化页面修改都必须可校验、可审计、可回撤。

客户端基础不变：

- `shadcn-ui` 提供稳定、可组合、可主题化的基础组件。
- `TanStack` 承接后管高频复杂状态，例如 table、form、query、virtual、sorting、filtering、pagination。
- `UnoCSS` 负责 utility、主题 token、布局和 preset 选择。

核心协议只内置后管高频通用能力。工作流、看板、日历、复杂 BI、行业表单等专业领域能力后期通过 Plugin 注入，避免 `PageDocument`、Node 和 Feature 无限膨胀。

## 阶段定义

### Stage A · MVP 完整版

目标：证明 Pooka 的核心闭环成立，可以用 AI 可靠生成和修改后管页面，而不是直接让 AI 写复杂 schema。

MVP Todolist：

- [x] AI 通过 Context Resolver 获得结构化上下文，而不是读取完整 PageDocument。
- [x] AI 只能调用 Tool，Tool 通过 Gateway、Policy、Capability、Schema 校验。
- [x] 设计态修改统一生成 `DocumentTransaction`，支持 undo / redo / diff / history。
- [x] Renderer 不依赖中文标题、节点位置或隐式约定推断业务行为。
- [x] CRUD、列表、详情、新建、编辑等基础后管页面可以稳定搭建和预览。
- [ ] playground 展示 Context、Tool、Transaction、Renderer/Runtime 错误。

### Stage B · Production 版

目标：从“可演示、可验证”升级到“可交付、可运营、可扩展”。

Production Todolist：

- [ ] 协议边界有 contract tests 和 migration tests 保护。
- [ ] DataSource / Runtime Action 有安全策略、Secret、权限与审计。
- [ ] Context Resolver 能支撑长会话、多模型、复杂页面变更。
- [ ] 支持工作区、持久化、权限、可观测、CI/CD、E2E 和回归测试。
- [ ] 核心能力稳定覆盖后管高频通用模式，低频领域能力通过 Plugin 扩展。

## 状态总览

| 里程碑 | 名称 | 阶段 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| P1 | 协议与页面搭建内核 | MVP | done | 常规设计态修改已收敛到 transaction，页面创建保留原子 replace |
| P2 | 后管组件与模板能力 | MVP | done | `toolbarActions` / `dialog.triggerMode` 已协议化并接入 renderer |
| P3 | 编辑器与可视化工作区 | MVP | todo | AST Tree、属性面板、选择联动、diff/timeline |
| P4 | Agent 与 Context Resolver | MVP | partial | Context Resolver 有雏形，需结构化强化 |
| P5 | Data / API / Runtime 安全 | Production | todo | API 策略、Secret、DataSource 适配、审计 |
| P6 | Feature / Plugin 生态 | Production | todo | 专业领域能力注入、扩展版本、迁移、插件隔离 |
| P7 | 工程质量与回归体系 | Production | todo | contract / visual / e2e / ci |
| P8 | 产品化工作区 | Production | todo | 多项目、自动保存、回收站、快照 |
| P9 | 账号权限与持久化 | Production | deferred | Auth、组织、RBAC、数据库 |
| P10 | 运维治理与开放能力 | Production | todo | observability、backup、SDK、部署 |

---

## Stage A · MVP 完整版

### P1 · 协议与页面搭建内核

目标：

- 建立 PageDocument / AST / Feature / Action / Binding 的稳定协议。
- 让 AI 修改页面时只操作 Tool，不直接写 schema。
- 所有页面设计态修改可校验、可审计、可回撤。

怎么做：

- [x] 定义 `PageDocument`、`ASTNode`、`FeatureInstance`、`RuntimeActionDefinition`。
- [x] 建立 Node / Feature Registry 与 Zod schema 校验。
- [x] 建立 `DocumentTransaction`、inverse transaction、undo / redo。
- [x] 建立基础 Tool：`node.*`、`table.*`、`form.*`、`action.*`、`query.*`、`binding.*`、`eventBinding.*`。
- [x] 收敛所有非创建类 Tool，禁止绕过 transaction 直接 `document.replace`。
- [x] 对 `page.create*` 明确建模：允许原子 `document.replace` 创建新文档，但其语义是创建新文档而不是更新现有文档。
- [x] 增加 transaction contract tests：baseRevision、inverse、changedNodeIds、顶层资源修改。
- [x] 将 `hideTrigger` 等实际使用字段正式加入协议 schema，避免 sample document 携带未声明 props。

涉及代码范围：

- `packages/protocol`
- `packages/document-core`
- `packages/tool-core`
- `packages/capability-core`
- `apps/web/src/app/api/tools`

MVP 验收：

- 任意设计态修改都有 ToolResult、diagnostics、changedNodeIds。
- undo / redo 不依赖 React 状态。
- 未注册节点、未注册 feature、未知 props 不允许静默进入 PageDocument。

Production 补充：

- 增加 schema migration。
- 增加多文档并发冲突处理。
- 增加审计日志与可追踪 commandId / transactionId。

### P2 · 后管组件、模板与声明式业务动作

目标：

- 覆盖后管常见页面：列表、详情、新建、编辑、CRUD 综合页。
- 基于 shadcn-ui、TanStack 和 UnoCSS 提供高频后管能力。
- Renderer 不通过中文标题、节点位置、硬编码 ID 推断业务行为。

怎么做：

- [x] 实现基础模板：CRUD / List / Detail / Create / Edit。
- [x] 恢复模板中心与新建页面向导。
- [x] 实现基础组件：Table、Form、Dialog、Drawer、Tabs、Card、Descriptions、Statistic。
- [x] 实现基础表格能力：sorting / pagination / filter / rowSelection / columnVisibility。
- [x] 实现 Batch Action、Advanced Search、Saved View。
- [x] 实现 Inline Edit / Expandable Row。
- [x] 实现 DateRange / Upload / CodeEditor / Tree / TreeTable / Cascader 的 MVP 版本。
- [x] 设计 `toolbarActions` 协议，替代 Renderer 中“查找新增用户弹框”这类业务推断。
- [x] 将表格顶部操作区拆分为 `primaryActions`、`batchActions`、`viewActions`、`queryActions` 的协议分组。
- [x] 支持 `toolbarActions` 绑定 RuntimeAction，例如 `dialog.open(createUserDialog)`。
- [x] 补 `dialog.hideTrigger` / `dialog.triggerMode` 协议，明确弹框是否自带触发器。
- [ ] 增加后管最佳实践模板：Dashboard、设置页、权限管理、审计日志、导入导出、分步表单。
- [ ] 明确审批流、复杂看板、日历排班、行业 BI 等专业领域模板后期由 Plugin 提供。

涉及代码范围：

- `packages/protocol`
- `packages/document-core`
- `packages/renderer-react`
- `packages/runtime-core`
- `packages/tool-core`
- `packages/ui`
- `apps/web/src/app/templates`
- `apps/web/src/app/playground`

MVP 验收：

- `/playground/crud` 不出现 `Unsupported node`。
- 表格主操作、批量操作、搜索、列设置、保存视图职责清晰。
- 新增、编辑、删除、提交、刷新查询都通过 RuntimeAction / EventBinding。
- Renderer 不再通过节点标题或中文文案推断业务操作。

Production 补充：

- 基于 shadcn-ui / TanStack / UnoCSS 提升高频后管体验。
- 增加模板生成质量评测。
- 增加视觉回归测试和可访问性测试。

### P3 · 编辑器与可视化工作区

目标：

- 让用户不只通过聊天改页面，也能用可视化方式选择、编辑、回看。
- Playground 成为 Agent 改动的可观测工作台。
- 建立接近成熟低代码编辑器的“点选、定位、修改、验证、回退”闭环。
- 所有可视化编辑最终仍落回 Tool / DocumentTransaction，不允许 UI 直接改 `PageDocument`。
- Preview、AST Tree、Inspector、属性面板共享同一份编辑器级 selection state；selection 不写入 `PageDocument`。

怎么做：

#### P3.1 · 编辑器状态与 Selection Model

- [x] 设计 `EditorSelectionState`：`selectedNodeId`、`hoveredNodeId`、`focusedPanel`、`selectionSource`。
- [x] 设计 `EditorViewportState`：预览尺寸、缩放、滚动位置、框选 overlay 状态。
- [x] selection 只保存在 playground/editor state，不进入 `PageDocument`。
- [x] selection 变化时同步 AST Tree、Preview overlay、Inspector、属性面板。
- [x] 为后续 Context Resolver 输出 `SelectionContext` 预留结构。

#### P3.2 · AST Tree / Document Outline

- [x] AST Tree 展示 `PageDocument.root` 节点层级。
- [x] 支持节点展开、收缩、递归层级展示。
- [x] 展示节点类型、节点 ID、关键业务标题，例如 table title、field label、dialog title。
- [x] 高亮 selected / hovered / recently changed 节点。
- [x] 支持定位到节点：点击树节点后 Preview 对应组件出现高亮框。
- [x] 支持基础按钮菜单：复制、删除、移动、插入。
- [x] 禁止在 AST Tree 内直接改 JSON；所有修改调用 Tool。

#### P3.3 · Preview 可视化选中与 Overlay

- [x] Renderer 输出稳定 `data-pooka-node-id` 标记，供 Preview overlay 定位。
- [x] Preview hover 组件时展示悬浮描边和节点标签。
- [x] Preview click 组件时选中节点，并同步 AST Tree / Inspector / 属性面板。
- [x] 选中节点时展示持久高亮框，支持滚动后重新计算位置。
- [x] 支持从 AST Tree 反向定位 Preview 节点并滚动到可见区域。
- [x] Overlay 只属于编辑器层，不写入 RuntimeState，也不污染最终渲染结果。

#### P3.4 · 属性面板 / Props & Feature Inspector

- [x] 根据当前节点 props 动态生成基础编辑表单。
- [x] 根据当前节点 features 动态生成 feature config JSON 编辑器。
- [x] 支持基础类型：string、number、boolean、array、object。
- [x] 支持字段级 JSON 校验，并展示 document diagnostics。
- [x] props 修改生成 `node.props.update` transaction。
- [x] feature 修改生成 `feature.update` transaction。
- [x] 支持只读查看 selection、transaction、diagnostics 等引用上下文摘要。
- [x] 属性面板不能绕过 Transaction 直接 mutate document。

#### P3.5 · 节点结构编辑

- [x] 支持节点复制、删除、移动、插入。
- [ ] 插入节点时基于 Node Definition 过滤允许的 parent / child 类型。
- [ ] 删除节点前展示引用影响，例如 binding、eventBinding、action input、feature config。
- [x] 移动节点时通过 transaction validation 校验结构合法性。
- [x] 复杂结构操作必须生成可回撤 transaction。
- [x] MVP 先支持按钮操作；拖拽、吸附线、快捷键放到 Production。

To Do List（补充）：

- [ ] 在插入面板增加“可插入节点类型”候选区，仅展示 Node Definition 允许的 child 类型。
- [ ] 在执行 `node.add` 前增加 parent/child 兼容性校验提示，失败时给出可替代节点建议。
- [ ] 增加删除前引用扫描：`bindings`、`eventBindings`、`actions`、feature config。
- [ ] 删除确认弹窗展示“受影响引用列表 + 自动修复策略（删除/解绑/保留占位）”。
- [ ] 将引用影响摘要写入 transaction metadata，便于 timeline 和审计查看。

#### P3.6 · Transaction Timeline / Diff / Checkpoint

- [x] 展示 transaction timeline：来源、时间、reason、changedNodeIds。
- [x] 展示语义 diff 摘要：节点新增、节点删除、props 修改、feature 修改、resource 修改。
- [ ] 支持点击 diff 条目定位 AST Tree 与 Preview 节点。
- [x] 支持 undo / redo，并展示 transaction 结果。
- [x] 支持手动 checkpoint，用于 AI 大改前后对比。
- [x] 区分用户可视化操作、AI Tool 操作、系统 migration 操作的展示字段。

To Do List（补充）：

- [ ] timeline diff 条目支持点击后定位到 AST Tree 对应节点并展开父路径。
- [ ] timeline diff 条目支持触发 Preview reveal，高亮对应节点（含不存在节点的降级提示）。
- [ ] 当 diff 涉及多个节点时支持“上一个/下一个变更节点”快捷跳转。
- [ ] 为 `resource.*` 变更补充定位策略（跳转到 Inspector 对应资源区而非 Preview）。

#### P3.7 · Agent / Tool 可观测面板

- [x] 展示 AI 收到的 Context Projection 摘要。
- [x] 展示 Tool / Transaction 参数、结果、diagnostics 摘要。
- [x] 展示 Capability 决策与 Policy 决策摘要。
- [x] 展示 Renderer / Runtime / Tool 错误摘要。
- [x] 展示最近 changedNodeIds 与当前 selection 的关联。
- [ ] 支持把某个错误或节点作为后续 Agent 输入上下文。

To Do List（补充）：

- [ ] 增加“作为下一轮 Agent 上下文”按钮：支持从错误项、节点项一键注入 chat request。
- [ ] 在上下文注入前展示预览（将追加的 SelectionContext/ErrorContext 片段）。
- [ ] 支持管理注入队列（添加、移除、清空），并在 ChatPanel 显示当前生效项。
- [ ] 记录每次注入来源（manual/auto）与时间，便于调试 Agent 输入来源。

#### P3.8 · 多尺寸 Preview

- [x] 支持 Desktop / Tablet / Mobile 预览尺寸。
- [x] 支持预览缩放与居中。
- [x] 支持尺寸切换后 overlay 重新计算。
- [x] MVP 只做同源 iframe 尺寸切换；严格 sandbox、CSP、跨域代理放到 Production。

涉及代码范围：

- `apps/web/src/components/playground-*`
- `apps/web/src/components/preview-*`
- `apps/web/src/components/document-inspector.tsx`
- `packages/document-core`
- `packages/protocol`
- `packages/tool-core`
- `packages/renderer-react`
- `packages/runtime-core`

MVP 验收：

- 用户可以在 Preview 中 hover / click 组件，并看到框选和选中效果。
- 用户可以在 AST Tree 中展开/收缩节点，并与 Preview 双向同步选中。
- 用户可以在属性面板编辑常见 props / feature config，修改必须生成 Tool / Transaction。
- 用户可以查看 transaction timeline、语义 diff、changedNodeIds，并执行 undo / redo。
- 用户可以查看 Agent Context、Tool Call、Capability / Policy 决策和错误诊断。
- P3 不要求拖拽布局、插件化属性编辑器或跨域安全沙箱。

Production 补充：

- 拖拽布局、吸附线、快捷键、命令面板。
- Preview sandbox / CSP / 跨域资源代理。
- Accessibility Inspector。
- 属性面板插件化 contribution。
- 大文档虚拟树、搜索、过滤、批量选择。
- Visual regression 与编辑器 E2E。

### P4 · Agent 与 Context Resolver

目标：

- 让 AI 稳定理解页面结构和当前任务，而不是读完整 JSON。
- 控制上下文大小，降低幻觉和错误引用。

怎么做：

- [x] 实现基础 `resolveAgentContext()`：DocumentSummary、NodeSummary、ToolSummary。
- [x] 设计正式 `AgentContext` 协议版本。
- [x] 引入 `SelectionContext`：当前选中节点、父子关系、可用操作。
- [x] 引入 `CapabilityContext`：当前用户/节点/feature 可用能力摘要。
- [x] 引入 `DataContext`：Query schema、字段 schema、接口返回摘要。
- [x] 引入 `ErrorContext`：最近 renderer/runtime/tool diagnostics。
- [x] 引入 `RecentChangeContext`：最近 transaction、changedNodeIds、ToolResult。
- [x] 支持上下文预算：按任务选择最小必要上下文。
- [x] 支持会话持久化与摘要压缩。
- [x] 支持 Plan / Execute / Verify 多阶段 Agent。
- [x] 支持 Diff Preview 与批量确认。

To Do List（补充）：

- [ ] 会话持久化接入 `packages/storage`：按 `conversationId` 持久化上下文摘要与关键 tool 轨迹。
- [ ] 摘要压缩策略落地：超预算时按“最近变更 > 选中节点 > 旧消息”优先级压缩。
- [ ] Plan / Execute / Verify 从静态描述升级为真实阶段状态流转（含失败回退）。
- [ ] Diff Preview 增加待确认队列与批量确认/拒绝 API，禁止未确认 destructive 变更直接执行。
- [ ] 在 `/api/chat` 增加上下文审计日志：budget 命中、截断字段、确认状态、阶段状态。

涉及代码范围：

- `packages/agent-core`
- `packages/tool-core`
- `packages/protocol`
- `packages/storage`
- `apps/web/src/app/api/chat`
- `apps/web/src/components/chat-*`

MVP 验收：

- AI 不读取完整 PageDocument。
- AI 不发明 node ID；所有目标来自 Context Resolver 或 Tool 查询。
- Agent 能解释自己将调用哪些工具，以及为什么。
- MVP 阶段完成结构化上下文、预算裁剪、最近变更摘要、Plan/Execute/Verify 阶段表达和 Diff Preview 摘要；production 阶段继续深化真实会话存储、长会话压缩策略和跨批次审批工作流。

Production 补充：

- 多模型 provider / 模型路由。
- Prompt / Tool / 模型评测集。
- token、延迟、成功率、成本面板。

---

## Stage B · Production 版

### P5 · Data、API 与 Runtime 安全

目标：

- 从 demo API 走向可接真实业务系统。
- DataSource、RuntimeAction、DataCommand 都有安全边界。

怎么做：

- [ ] 设计 DataSource Policy：URL allowlist、method allowlist、header 策略。
- [ ] 设计 Secret Reference，不允许 secret 明文进入 PageDocument。
- [ ] 设计 Query / Command 执行 adapter，统一 REST / GraphQL / SQL / RPC。
- [ ] 设计 OpenAPI / JSON Schema 导入，生成 query / table / form 初稿。
- [ ] 设计 Mock / Fixture / Preview Data。
- [ ] 设计 Query cache / retry / stale / pagination / sorting 的统一协议。
- [ ] 设计 RuntimeAction 审计日志。
- [ ] 设计 destructive data command 的确认流程。

涉及代码范围：

- `packages/protocol`
- `packages/runtime-core`
- `packages/tool-core`
- `packages/capability-core`
- `packages/storage`
- `apps/web/src/app/api`

Production 验收：

- 外部 API 调用必须经过 policy。
- Secret 不进入 PageDocument、ToolResult、日志和前端 bundle。
- Data command 有审计和错误诊断。

### P6 · Feature 与 Plugin 生态

目标：

- 让 Pooka 能持续扩展组件、feature、tool、renderer，而不破坏核心协议。
- 让专业领域和特殊领域能力通过 Plugin 注入，不进入核心协议。

怎么做：

- [ ] 完善 Feature dependency / conflict / target 校验。
- [ ] 增加 Feature migration 和版本协商。
- [ ] 定义 Plugin manifest。
- [ ] 支持本地插件安装、启用、禁用。
- [ ] 支持 plugin capability / policy 声明。
- [ ] 支持 renderer contribution，但不能绕过 PageDocument 和 RuntimeAction。
- [ ] 提供领域插件示例，例如 workflow、kanban、calendar 或 chart plugin。

涉及代码范围：

- `packages/protocol`
- `packages/document-core`
- `packages/tool-core`
- `packages/capability-core`
- `packages/renderer-react`

Production 验收：

- 内建 feature 与插件 feature 使用同一注册机制。
- 插件无法直接修改 PageDocument 或 RuntimeState。
- 核心不因单个专业领域需求增加专用 Node / Feature。

### P7 · 工程质量与回归体系

目标：

- 让协议型系统具备长期演进的安全网。

怎么做：

- [ ] Schema contract tests。
- [ ] Tool contract tests。
- [ ] Renderer snapshot / visual regression。
- [ ] RuntimeAction tests。
- [ ] E2E：AI 修改页面 -> Tool -> Transaction -> Preview。
- [ ] ESLint / Prettier / 依赖边界。
- [ ] CI/CD / Preview Deployment。
- [ ] Storybook 或组件实验场。

涉及代码范围：

- 根目录工程配置
- `packages/*`
- `apps/web`
- `docs/design`

Production 验收：

- 关键协议变更会触发测试失败。
- 常见页面模板有视觉回归保护。

### P8 · 产品化工作区

目标：

- 从单文档 demo 走向多项目、多页面、可恢复的工作区。

怎么做：

- [ ] Workspace / Project / Page / Conversation 数据模型。
- [ ] 自动保存与恢复。
- [ ] 复制、归档、回收站。
- [ ] 文档快照与 checkpoint。
- [ ] 分支、锁定、冲突处理。
- [ ] 多页面导航和页面间引用。

涉及代码范围：

- `packages/storage`
- `packages/protocol`
- `apps/web`

Production 验收：

- 用户能管理多个项目和页面。
- 误操作可以恢复。

### P9 · 账号、权限与持久化

目标：

- 在核心协议稳定后接入正式业务系统能力。

怎么做：

- [ ] Authentication。
- [ ] Organization / Member。
- [ ] RBAC / ABAC。
- [ ] PostgreSQL 持久化。
- [ ] Audit Log。
- [ ] Rate limit / quota。

涉及代码范围：

- `apps/web`
- `packages/storage`
- `packages/capability-core`
- `packages/protocol`

Production 验收：

- 权限上下文能进入 Capability / Policy / Context Resolver。
- 持久化不改变 PageDocument 协议。

### P10 · 运维、开放与商业化

目标：

- 让 Pooka 可以部署、观测、扩展和对外集成。

怎么做：

- [ ] Structured Logging。
- [ ] Metrics / Tracing / Error Tracking。
- [ ] Backup / Restore / Runbook。
- [ ] Feature Flag。
- [ ] CLI / Headless Kernel SDK。
- [ ] Embed SDK。
- [ ] Cloud / Self-hosted 部署方案。
- [ ] 示例库、教程、插件开发文档。

涉及代码范围：

- `apps/web`
- `packages/*`
- `docs/design`
- 部署配置

Production 验收：

- 能定位线上错误、恢复数据、度量成本。
- 外部开发者可以基于 Pooka 构建插件或集成。

---

## 下一批执行顺序

建议按下面顺序推进 MVP 完整版：

1. `P4`：强化 Context Resolver，建立正式 AgentContext 版本。
2. `P3`：补 AST Tree、属性面板、diff/timeline，让 AI 修改可观测。
3. `P5`：开始 DataSource / RuntimeAction 安全策略设计。
4. `P6`：推进 Plugin manifest 和专业领域插件注入示例。
5. `P7`：补 contract tests、visual regression 和 E2E。

## Backlog 执行规则

1. 每次只选择一个里程碑作为主目标。
2. 同一里程碑内优先按“协议 -> definition -> kernel/runtime -> tool -> renderer -> sample -> test -> docs”顺序推进。
3. Renderer 中出现业务推断时，必须回到协议层补声明式表达。
4. Tool 如果修改 PageDocument，必须能进入统一回撤、diff、audit 流程。
5. 未完成但已开始的任务，要补充当前进度和 blocker，不能静默标记 done。
