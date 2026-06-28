# Pooka 项目全景 Roadmap

本文档不是“灵感清单”，而是后续持续执行的任务总表。
目标是让任何接手的模型或开发者都能直接理解：

- 现在做到哪里
- 每个阶段要解决什么问题
- 每个任务拆成哪些子任务
- 应该改哪些工程目录
- 为什么这样设计

默认架构边界不变：

- `PageDocument` 是设计态真相
- `RuntimeState` / QueryCache 是运行态真相
- AI 只能通过 Tool Gateway 修改系统
- Renderer 不直接发明协议，协议先于实现

---

## 当前状态总览

### P1 · 页面搭建能力

- [x] 通用页面结构 Tool：`node.add` / `node.update` / `node.remove` / `node.move`
- [x] 通用交互编排 Tool：`action.add` / `action.update` / `eventBinding.add` / `eventBinding.update`
- [x] 通用数据编排 Tool：`query.add` / `query.update` / `binding.add` / `binding.update`
- [x] 标准页面模板：`list` / `detail` / `create` / `edit`
- [x] 按钮、表格行操作、表单提交、弹框打开/关闭的统一运行时链路
- [x] 模板中心与新建页面向导

### P2 · 组件与后管能力

#### L1 · 状态复核

- [x] TanStack Table：sorting / pagination / filter / rowSelection / columnVisibility
- [x] Batch Action：selection -> `table.batchAction`
- [x] Advanced Search（client）
- [x] TanStack Form 基础接入
- [x] Column Settings
- [x] Descriptions / Statistic / Card / Drawer / Tabs
- [x] Navigation / Breadcrumb

#### L2 · 状态复核

- [x] Advanced Search 升级为 query params / server mode 联动
- [x] Saved View

#### L2 · 待完成

- [x] Inline Edit / Expandable Row
- [x] TanStack Form + Zod
- [x] DateRange / Upload / CodeEditor
- [x] Permission Boundary
- [x] Tree / TreeTable / Cascader

---

## 任务书写规范

下面每个任务使用统一结构：

- 目标：任务想解决的业务问题
- 子任务：可以直接派发执行的实现步骤
- 涉及目录：优先检查与修改的工程位置
- 设计思路：为什么这样做
- 完成标准：什么叫完成

---

## P2 · 组件与后管能力

### L2.1 · Inline Edit / Expandable Row

- 状态：`done`
- 目标：
  - 让表格不只支持“跳转/弹框编辑”，还支持行内编辑与行展开内容
  - 为高频后台场景补齐更成熟的表格交互能力

- 子任务：
  - [x] 在协议层定义 `table.inlineEdit` feature schema
  - [x] 在协议层定义 `table.expandableRow` feature schema
  - [x] 在 `document-core` 注册 feature definition 与默认 config
  - [x] 在 `renderer-react` 中实现单元格编辑态、保存态、取消态
  - [x] 在 `renderer-react` 中实现 expandable row 展开内容区域
  - [x] 复用现有 runtime action，必要时补 `runtime.table.setEditingRow`
  - [x] 为 `tool-core` 增加启用/配置此 feature 的设计工具
  - [x] 更新模板或 sample document，给出一个可演示示例
  - [x] 为 renderer / document-core / tool-core 增加测试

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/runtime-core`
  - `packages/tool-core`
  - `apps/web/src/app/users`
  - `docs/design/architecture`

- 设计思路：
  - 行内编辑和展开行都属于 `DataTable` 的能力扩展，优先建模为 Feature，而不是新 Node
  - 只有当交互模型明显脱离表格语义时，才升级成新 Node
  - 行内编辑尽量复用现有 Form / RuntimeAction 体系，不要造第二套表单状态

- 完成标准：
  - 可以配置列是否支持 inline edit
  - 可以配置表格是否支持 expandable row
  - 行编辑支持保存/取消/校验反馈
  - 展开行可以渲染自定义内容区域

### L2.2 · TanStack Form + Zod

- 状态：`done`
- 目标：
  - 把当前基础表单能力升级到“可用于真实页面搭建”的水平
  - 建立字段级、表单级、提交级统一校验体系

- 子任务：
  - [x] 在 `protocol` 为 `field` / `form` 增加 schema 相关配置字段
  - [x] 设计字段 validators 与表单 validators 的协议表达方式
  - [x] 在 `renderer-react` 中接入 Zod 校验结果映射
  - [x] 支持 touched / dirty / submitCount / isValid / isSubmitting 等元状态
  - [x] 支持字段级错误与表单级错误展示
  - [x] 支持服务端回填错误映射到指定字段
  - [x] 为 `tool-core` 增加字段规则配置工具
  - [x] 为 create / edit 模板补齐校验示例
  - [x] 增加测试

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/tool-core`
  - `apps/web/src/app/users/create`
  - `apps/web/src/app/users/[id]/edit`

- 设计思路：
  - 运行时仍然以 TanStack Form 为主，Zod 负责 schema 校验与规则表达
  - 设计时的字段配置要尽量声明式，不把任意函数写入 `PageDocument`
  - 校验结果既要能给用户看，也要能被 AI/Inspector 读懂

- 完成标准：
  - 支持 Zod schema 校验
  - 字段错误、表单错误、提交错误都能统一展示
  - create / edit 页面有完整演示链路

### L2.3 · DateRange / Upload / CodeEditor

- 状态：`done`
- 目标：
  - 补齐后台高频字段类型
  - 为复杂筛选、文件上传、DSL/JSON 配置类场景打基础

- 子任务：
  - [x] 新增 `date-range` 字段类型
  - [x] 新增 `upload` 字段类型
  - [x] 新增 `code-editor` 字段类型
  - [x] 为三者定义 protocol schema 与默认 props
  - [x] 在 `renderer-react` 中实现对应控件
  - [x] `upload` 先接 MVP 文件暂存方案
  - [x] `code-editor` 复用当前 Inspector 技术路线，统一体验
  - [x] 更新样例页面与模板演示
  - [x] 增加测试

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/storage`
  - `apps/web/src/app/api`
  - `apps/web/src/components`

- 设计思路：
  - `DateRange` 是 Form Field 的扩展，不是独立页面能力
  - `Upload` 先做服务端暂存，不提前引入完整对象存储依赖
  - `CodeEditor` 优先统一到现有 Monaco 路线，避免 Inspector 和表单编辑器分裂

- 完成标准：
  - 三种字段都能在表单中工作
  - 能与 runtime / submit / validation 链路协同
  - 至少各有一个样例页面

### L2.4 · Permission Boundary

- 状态：`done`
- 目标：
  - 在不引入完整登录体系的前提下，先预留“能力边界”
  - 为后续 RBAC 接入做好协议与渲染层准备

- 子任务：
  - [x] 定义最小权限表达模型：view / edit / hidden / disabled
  - [x] 在 `protocol` 设计节点级、操作级权限约束
  - [x] 在 `renderer-react` 中实现 hidden / disabled 的 UI 行为
  - [x] 在 `tool-core` 中加入 capability / policy 占位判断
  - [x] 样例页面加入一个有限权限演示
  - [x] 文档补充“先能力边界，后认证系统”的设计说明

- 涉及目录：
  - `packages/protocol`
  - `packages/capability-core`
  - `packages/tool-core`
  - `packages/renderer-react`
  - `docs/design/architecture`

- 设计思路：
  - 当前不做认证，不代表完全没有权限边界
  - 先让页面和工具知道“哪些能力可能受限制”
  - 后续接入登录、组织、RBAC 时只扩展上下文来源，不推翻协议

- 完成标准：
  - 至少能在页面上配置 hidden / disabled
  - Tool 执行链路中能识别并返回权限相关诊断

### L2.5 · Tree / TreeTable / Cascader

- 状态：`done`
- 目标：
  - 覆盖后台常见的层级数据场景
  - 验证当前 Node / Feature 架构能否支撑更复杂的层级 UI

- 子任务：
  - [x] 设计 `tree` Node
  - [x] 设计 `tree-table` Node 或明确其是否作为 `data-table` feature
  - [x] 设计 `cascader` Field
  - [x] 补协议 schema 与 definition registry
  - [x] 实现基础渲染
  - [x] 实现展开/折叠/选择事件
  - [x] 增加样例页与测试

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/tool-core`
  - `apps/web/src/app`

- 设计思路：
  - `Tree` 与 `Cascader` 语义上已明显不同于普通表格/字段，优先作为新 Node
  - `TreeTable` 需要先评估：如果仅是表格的层级展开，可以先尝试 feature；如果交互模型很复杂，再升级成新 Node

- 完成标准：
  - 至少有基础可用版本
  - 设计文档中明确为什么它们是新 Node 或 Feature

---

## 后续模板库候选

当前可用模板包括：

- [x] CRUD 综合演示模板
- [x] List 列表页模板
- [x] Detail 详情页模板
- [x] Create 新建页模板
- [x] Edit 编辑页模板

后续可继续补充更贴近后管落地场景的模板：

- [ ] Dashboard / Metrics 看板页
- [ ] Master-Detail 主从详情页
- [ ] Approval Workflow 审批流页面
- [ ] Settings 配置中心页面
- [ ] Role / Permission 权限管理页面
- [ ] Audit Log / Operation Log 审计日志页面
- [ ] Import / Export 批量导入导出页面
- [ ] Kanban / Pipeline 流程看板页面
- [ ] Calendar / Schedule 日程排班页面
- [ ] Wizard / Step Form 分步表单页面

---

## P3 · 编辑器体验

### P3.1 · AST Tree / 属性面板 / 可视化选择

- 状态：`todo`
- 目标：
  - 让页面编辑从“聊天驱动为主”走向“聊天 + 可视化编辑协同”

- 子任务：
  - [ ] AST Tree 展示节点层级
  - [ ] 点击节点同步高亮 Preview
  - [ ] 右侧属性面板支持编辑 props / features
  - [ ] 选中节点后支持删除、移动、复制
  - [ ] Inspector 与属性面板统一节点选中状态

- 涉及目录：
  - `apps/web/src/components`
  - `packages/document-core`
  - `packages/protocol`

- 设计思路：
  - 选中状态是编辑器级状态，不应写入 `PageDocument`
  - 可视化操作最终仍应转成 transaction / tool

- 完成标准：
  - 能通过点击树与预览双向联动选择节点
  - 能编辑常见 props 和 feature config

### P3.2 · 拖拽布局 / 吸附 / 快捷键 / 命令面板

- 状态：`todo`
- 目标：
  - 建立“高频操作不全靠聊天”的编辑效率体系

- 子任务：
  - [ ] 设计节点拖拽移动体验
  - [ ] 增加快捷键：撤销、重做、删除、复制
  - [ ] 增加命令面板：快速跳转工具与节点操作
  - [ ] 为布局容器增加插入提示与吸附反馈

- 涉及目录：
  - `apps/web/src/components/playground-*`
  - `packages/document-core`

- 设计思路：
  - 交互层提升效率，但底层仍落回 transaction

- 完成标准：
  - 能通过拖拽与命令面板完成常见结构编辑

### P3.3 · Transaction Diff / Timeline / Checkpoint

- 状态：`todo`
- 目标：
  - 让 AI 修改可追踪、可比较、可回退

- 子任务：
  - [ ] 展示 transaction 列表
  - [ ] 支持 checkpoint / snapshot
  - [ ] 支持 diff viewer
  - [ ] 支持按 transaction 回放

- 涉及目录：
  - `packages/document-core`
  - `apps/web/src/components`

- 设计思路：
  - Diff 优先展示语义 diff，而不是纯 JSON diff

- 完成标准：
  - 可以查看一次 AI 改动到底改了哪些节点和字段

### P3.4 · 多端预览 / Preview 沙箱 / Accessibility Inspector

- 状态：`todo`
- 目标：
  - 把预览从“能看”提升到“可信”

- 子任务：
  - [ ] Desktop / Tablet / Mobile 预览尺寸切换
  - [ ] Preview iframe 更清晰的 sandbox / CSP 方案
  - [ ] 基础可访问性检查结果展示

- 涉及目录：
  - `apps/web/src/components/preview-*`
  - `docs/design/architecture`

- 设计思路：
  - 预览环境要尽量接近最终渲染环境，但不能破坏编辑器安全边界

- 完成标准：
  - 可切换预览设备尺寸
  - 基础 a11y 问题可见

---

## P4 · AI Agent

### P4.1 · 多 Provider / 模型路由

- 状态：`todo`
- 目标：
  - 让 Agent 层和具体模型供应商解耦

- 子任务：
  - [ ] 抽象 provider adapter
  - [ ] 支持 model routing
  - [ ] 统一重试、限流、错误映射

- 涉及目录：
  - `packages/agent-core`
  - `apps/web/src/app/api/chat`

- 设计思路：
  - 模型接入层要薄，任务编排层不要依赖某家 SDK 特性

- 完成标准：
  - 至少支持两个 provider 配置切换

### P4.2 · 会话持久化 / 摘要 / 检索 / Context Resolver

- 状态：`todo`
- 目标：
  - 提升长会话稳定性与上下文质量

- 子任务：
  - [ ] 聊天消息持久化
  - [ ] 长上下文摘要
  - [ ] 页面结构 / 选中节点 / 错误 / schema 统一注入上下文
  - [ ] 设计 Context Resolver 输出结构

- 涉及目录：
  - `packages/agent-core`
  - `packages/storage`
  - `packages/protocol`
  - `apps/web/src/components/chat-*`

- 设计思路：
  - Agent 拿到的是“结构化上下文”，不是随意拼字符串

- 完成标准：
  - 长会话下仍能稳定理解当前页面与修改范围

### P4.3 · Plan / Execute / Verify 多阶段 Agent

- 状态：`todo`
- 目标：
  - 让 AI 从“单轮改一处”走向“可执行一组有验证的任务”

- 子任务：
  - [ ] 设计 plan schema
  - [ ] 拆分 execute 与 verify 阶段
  - [ ] 引入失败重试与回退策略

- 涉及目录：
  - `packages/agent-core`
  - `packages/tool-core`

- 设计思路：
  - 规划、执行、验证分层，避免模型一次输出承担过多隐式职责

- 完成标准：
  - Agent 能生成计划并按阶段执行

### P4.4 · Diff 预览 / 批量确认 / Prompt & Tool Evaluation

- 状态：`todo`
- 目标：
  - 提高 AI 修改可控性与可评估性

- 子任务：
  - [ ] 批量修改前的 diff preview
  - [ ] 批量确认流程
  - [ ] Prompt / Tool / 模型评测集
  - [ ] 成功率 / token / latency 统计

- 涉及目录：
  - `packages/agent-core`
  - `apps/web/src/components`
  - `docs/design`

- 设计思路：
  - 评测必须围绕真实页面修改任务，而不是抽象问答

- 完成标准：
  - 可以度量“某模型/某 prompt 是否真的更好”

---

## P5 · Data 与 Integration

### P5.1 · OpenAPI / JSON Schema 导入

- 状态：`todo`
- 目标：
  - 从外部接口描述快速生成 query / form / table 基础骨架

- 子任务：
  - [ ] 解析 OpenAPI / JSON Schema
  - [ ] 映射到字段类型与 query 定义
  - [ ] 生成初始模板页面

- 涉及目录：
  - `packages/protocol`
  - `packages/tool-core`
  - `packages/document-core`

- 设计思路：
  - 导入是“生成初稿”，不是强绑定外部协议

- 完成标准：
  - 给一个 schema 能生成可编辑页面草稿

### P5.2 · REST / GraphQL / SQL / RPC DataSource

- 状态：`todo`
- 目标：
  - 把数据源从 MVP HTTP 扩展成更通用体系

- 子任务：
  - [ ] 扩展 dataSource type
  - [ ] 设计各类 data source config schema
  - [ ] 统一 query / command 执行适配层

- 涉及目录：
  - `packages/protocol`
  - `packages/runtime-core`
  - `packages/tool-core`

- 设计思路：
  - Query / Command 协议层不应直接泄露某类数据源的 SDK 细节

- 完成标准：
  - 至少新增一种非 HTTP 数据源适配

### P5.3 · Secret / Mock / Cache / Webhook / Gateway

- 状态：`todo`
- 目标：
  - 让数据层从 demo 变成可配置平台能力

- 子任务：
  - [ ] Secret 引用机制
  - [ ] Mock Server / Fixture
  - [ ] 更完整 Query Cache 策略
  - [ ] Webhook / 异步任务
  - [ ] 企业 API Gateway 对接

- 涉及目录：
  - `packages/protocol`
  - `packages/storage`
  - `apps/web/src/app/api`

- 设计思路：
  - Secret 永远不进入 `PageDocument`

- 完成标准：
  - 数据源配置与运行边界更清晰

---

## P6 · Feature 与 Plugin 生态

### P6.1 · Feature 依赖 / 冲突 / 迁移 / 版本协商

- 状态：`todo`
- 目标：
  - 让 feature 生态真正可扩展、可升级

- 子任务：
  - [ ] 完善 feature dependency / conflict 校验
  - [ ] 补 feature migration
  - [ ] 明确版本协商策略

- 涉及目录：
  - `packages/document-core`
  - `packages/protocol`
  - `packages/tool-core`

- 设计思路：
  - 扩展生态先解决兼容性，再谈数量

- 完成标准：
  - Feature 启用/配置/升级都可被系统校验

### P6.2 · Plugin Manifest / 安装 / 隔离 / Marketplace

- 状态：`todo`
- 目标：
  - 形成第三方扩展能力的最小产品闭环

- 子任务：
  - [ ] Plugin manifest 规范
  - [ ] 安装 / 启停 / 隔离机制
  - [ ] capability 与权限模型
  - [ ] marketplace 元数据

- 涉及目录：
  - `packages/protocol`
  - `packages/tool-core`
  - `packages/capability-core`
  - `docs/design/architecture`

- 设计思路：
  - 插件不是直接改页面，而是注册定义与能力

- 完成标准：
  - 至少支持本地插件注册与启停

---

## P7 · 工程与质量

### P7.1 · 代码规范 / Contract Tests / Visual Regression / E2E

- 状态：`todo`
- 目标：
  - 建立可持续迭代的质量地基

- 子任务：
  - [ ] ESLint / Prettier / 依赖边界
  - [ ] Schema / Tool / Plugin Contract Tests
  - [ ] Visual Regression
  - [ ] Accessibility / 性能 / 安全 E2E

- 涉及目录：
  - 根目录工程配置
  - `packages/*`
  - `apps/web`

- 设计思路：
  - 协议型系统最怕“看起来能跑，实际边界失真”，所以 Contract Tests 优先级很高

- 完成标准：
  - 关键协议和核心页面具备自动化保护

### P7.2 · 性能 / CI-CD / Storybook

- 状态：`todo`
- 目标：
  - 降低回归风险，提高交付速度

- 子任务：
  - [ ] bundle 分析与懒加载
  - [ ] migration test
  - [ ] preview deployment / release automation
  - [ ] Storybook 或组件实验场

- 涉及目录：
  - 根目录 CI 配置
  - `apps/web`
  - `packages/ui`

- 完成标准：
  - 发布和回归检查更自动化

---

## P8 · 产品化基础

### P8.1 · 工作区 / 自动保存 / 回收站 / 多人协作前置

- 状态：`todo`
- 目标：
  - 从“单文档 demo”走向“多文档产品”

- 子任务：
  - [ ] 项目 / 页面 / 会话工作区模型
  - [ ] 自动保存与恢复
  - [ ] 复制 / 归档 / 回收站
  - [ ] 文档锁 / 分支 / 快照冲突方案

- 涉及目录：
  - `packages/storage`
  - `apps/web`
  - `docs/design`

- 设计思路：
  - 先把单人单工作区打扎实，再考虑多人实时协作

- 完成标准：
  - 多页面与多文档可管理

---

## P9 · 账户、权限与持久化

### P9.1 · Authentication / 组织 / RBAC / PostgreSQL

- 状态：`deferred`
- 目标：
  - 在页面搭建系统稳定后，再引入正式账号体系

- 子任务：
  - [ ] Authentication
  - [ ] 组织 / 成员 / RBAC
  - [ ] PostgreSQL 持久化
  - [ ] Audit Log / Rate Limit / Quota

- 涉及目录：
  - `apps/web`
  - `packages/storage`
  - `packages/capability-core`

- 设计思路：
  - 当前明确后移，不提前绑死技术选型

- 完成标准：
  - 认证与权限系统接入后，不推翻当前协议

---

## P10 · 运维与治理

### P10.1 · Logging / Metrics / Tracing / Error Tracking / Backup

- 状态：`todo`
- 目标：
  - 从 MVP 运转转向可运维

- 子任务：
  - [ ] Structured Logging
  - [ ] Metrics / Tracing
  - [ ] Error Tracking
  - [ ] Feature Flag
  - [ ] Backup / Restore / SLA / Runbook

- 涉及目录：
  - `apps/web`
  - 部署与运行配置

- 设计思路：
  - 先保证核心链路能被观察，再扩展平台监控面

- 完成标准：
  - 能定位线上错误、观测关键指标、恢复核心数据

---

## P11 · 开放与商业化

### P11.1 · CLI / SDK / Embed / 部署方案 / 文档体系

- 状态：`todo`
- 目标：
  - 让 Pooka 不只是一个站点，而是一个可嵌入、可分发的平台

- 子任务：
  - [ ] CLI / Headless Kernel SDK
  - [ ] Embed SDK
  - [ ] Cloud / Self-hosted
  - [ ] 示例库 / 教程 / 插件开发文档
  - [ ] RFC / 社区贡献流程

- 涉及目录：
  - `packages/*`
  - `apps/web`
  - `docs/design`

- 设计思路：
  - 开放能力必须建立在协议稳定和插件边界清晰的前提下

- 完成标准：
  - 外部开发者可以基于 Pooka 搭建自己的扩展或集成

---

## 下一批建议直接执行的任务

如果后续继续按当前优先级推进，建议按下面顺序执行：

1. `P2 / L2.1` Inline Edit / Expandable Row
2. `P2 / L2.2` TanStack Form + Zod
3. `P2 / L2.3` DateRange / Upload / CodeEditor
4. `P3 / P3.1` AST Tree / 属性面板 / 可视化选择
5. `P4 / P4.2` 会话持久化 / Context Resolver

这样可以保持节奏：

- 先把“页面搭建能力”补厚
- 再把“编辑器可视化能力”补足
- 最后推进更强的 AI 工作流
---

## Sprint Backlog

本节将 roadmap 再细化为“按执行顺序排列的冲刺清单”。
默认每个 Sprint 都满足：

- 有明确起点与终点
- 有可演示结果
- 有尽量完整的验证闭环
- 后一个 Sprint 尽量建立在前一个 Sprint 的稳定输出之上

说明：

- `Now` 表示建议立刻开始
- `Next` 表示依赖前一轮输出，适合作为下一冲刺
- `Later` 表示暂不优先，但已具备明确入口

### Sprint 1 · Table 进入“真实可编排”阶段

- 优先级：`Now`
- 对应阶段：
  - `P2 / L2.1`
- 目标：
  - 完成 Inline Edit / Expandable Row
  - 让 DataTable 从“CRUD 演示型”进入“业务可用型”

- 任务清单：
  - [ ] 定义 `table.inlineEdit` feature schema
  - [ ] 定义 `table.expandableRow` feature schema
  - [ ] 在 `document-core` 注册 definition
  - [ ] 在 `renderer-react` 实现 inline edit UI
  - [ ] 在 `renderer-react` 实现 expandable row UI
  - [ ] 在 `runtime-core` 补齐必要 runtime action / state
  - [ ] 在 `tool-core` 增加 enable / configure 工具
  - [ ] 在 `/users` 示例中加入一组演示
  - [ ] 增加 typecheck / test 覆盖

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/runtime-core`
  - `packages/tool-core`
  - `apps/web/src/app/users`

- 输出物：
  - 一个支持行内编辑与展开行的 DataTable
  - 一条可由 AI 配置的 feature 能力链

- 完成定义：
  - `/users` 页面可直接演示 inline edit 和 expandable row
  - 文档、工具、渲染一致

### Sprint 2 · Form 进入“真实可校验”阶段

- 优先级：`Next`
- 对应阶段：
  - `P2 / L2.2`
- 目标：
  - 把表单从基础可用提升到真实后台可交付

- 任务清单：
  - [ ] 设计 field / form schema 校验配置
  - [ ] 接入 Zod 校验映射
  - [ ] 支持 touched / dirty / submit meta
  - [ ] 支持字段错误、表单错误、服务端错误映射
  - [ ] 为 create / edit 模板补示例
  - [ ] 为 AI tool 增加表单规则配置工具
  - [ ] 增加测试

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/tool-core`
  - `apps/web/src/app/users/create`
  - `apps/web/src/app/users/[id]/edit`

- 输出物：
  - 一套声明式表单规则体系
  - 一套可被 AI 与 Inspector 识别的校验反馈体系

- 完成定义：
  - create / edit 页面具备完整校验体验
  - AI 可配置校验规则，运行时正确执行

### Sprint 3 · 高频字段补齐

- 优先级：`Next`
- 对应阶段：
  - `P2 / L2.3`
- 目标：
  - 补齐 DateRange / Upload / CodeEditor 三个高频组件

- 任务清单：
  - [ ] `date-range` field
  - [ ] `upload` field
  - [ ] `code-editor` field
  - [ ] 接入暂存上传 API
  - [ ] 统一 Monaco / Inspector 编辑体验
  - [ ] 为三种字段分别提供页面示例
  - [ ] 增加测试

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/storage`
  - `apps/web/src/app/api`
  - `apps/web/src/components`

- 输出物：
  - 三类可直接用于后台搭建的字段

- 完成定义：
  - 能被表单系统、AI 工具、样例页面同时使用

### Sprint 4 · 最小权限边界

- 优先级：`Next`
- 对应阶段：
  - `P2 / L2.4`
- 目标：
  - 不引入登录系统的前提下，先完成 UI 与 Tool 侧的权限边界

- 任务清单：
  - [ ] 定义 hidden / disabled / readOnly 权限表达
  - [ ] 节点级与操作级 capability 占位
  - [ ] renderer 支持 hidden / disabled 行为
  - [ ] tool 执行链补权限诊断
  - [ ] 样例页面补权限演示

- 涉及目录：
  - `packages/protocol`
  - `packages/capability-core`
  - `packages/tool-core`
  - `packages/renderer-react`

- 输出物：
  - 一套“未接认证也能先工作的权限边界”

- 完成定义：
  - 页面与 Tool 均能反映权限限制

### Sprint 5 · 层级组件起步

- 优先级：`Later`
- 对应阶段：
  - `P2 / L2.5`
- 目标：
  - 建立 Tree / TreeTable / Cascader 的第一版协议与渲染

- 任务清单：
  - [ ] 评估 TreeTable 应作为 Feature 还是新 Node
  - [ ] 定义 `tree` Node
  - [ ] 定义 `cascader` Field
  - [ ] 实现基础渲染与交互
  - [ ] 增加示例与测试

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/renderer-react`
  - `packages/tool-core`

- 输出物：
  - 第一版层级数据组件体系

- 完成定义：
  - 至少能支持基础树、层级选择与简单树表

### Sprint 6 · 编辑器进入可视化协同时代

- 优先级：`Next`
- 对应阶段：
  - `P3 / P3.1`
- 目标：
  - 补齐 AST Tree、属性面板、可视化选中联动

- 任务清单：
  - [ ] AST Tree 面板
  - [ ] Preview 选中高亮
  - [ ] 属性面板编辑 props / features
  - [ ] Inspector 与可视化选中状态统一
  - [ ] 常见节点支持删除 / 移动 / 复制

- 涉及目录：
  - `apps/web/src/components`
  - `packages/document-core`
  - `packages/protocol`

- 输出物：
  - 一个“聊天 + 可视化”双工作流编辑器

- 完成定义：
  - 不依赖聊天，也能完成基础页面编辑

### Sprint 7 · 编辑器效率增强

- 优先级：`Later`
- 对应阶段：
  - `P3 / P3.2`
  - `P3 / P3.3`
- 目标：
  - 提升结构编辑效率，并补齐变更可追踪能力

- 任务清单：
  - [ ] 拖拽布局
  - [ ] 快捷键
  - [ ] 命令面板
  - [ ] Transaction Timeline
  - [ ] Diff Viewer
  - [ ] Checkpoint / Snapshot

- 涉及目录：
  - `apps/web/src/components/playground-*`
  - `packages/document-core`

- 输出物：
  - 一套更接近成熟低代码编辑器的效率工具

- 完成定义：
  - 用户可快速编辑，并能回看 AI / 用户的改动历史

### Sprint 8 · Agent 上下文稳定化

- 优先级：`Next`
- 对应阶段：
  - `P4 / P4.2`
- 目标：
  - 让 Agent 能更稳定理解当前页面、节点、错误与意图

- 任务清单：
  - [ ] 会话消息持久化
  - [ ] 摘要压缩
  - [ ] Context Resolver 结构化输出
  - [ ] 把页面结构 / 选中节点 / 诊断信息接入上下文
  - [ ] 为聊天面板加入可视化上下文状态反馈

- 涉及目录：
  - `packages/agent-core`
  - `packages/storage`
  - `packages/protocol`
  - `apps/web/src/components/chat-*`

- 输出物：
  - 一套稳定的 Agent 上下文层

- 完成定义：
  - 多轮长会话中，AI 仍能准确定位当前编辑目标

### Sprint 9 · Agent 规划与验证

- 优先级：`Later`
- 对应阶段：
  - `P4 / P4.3`
  - `P4 / P4.4`
- 目标：
  - 让 AI 具备 plan / execute / verify 的多阶段能力

- 任务清单：
  - [ ] plan schema
  - [ ] execute / verify 分层
  - [ ] diff preview
  - [ ] 批量确认
  - [ ] prompt / tool / model evaluation
  - [ ] token / latency / success rate 指标

- 涉及目录：
  - `packages/agent-core`
  - `packages/tool-core`
  - `apps/web/src/components`

- 输出物：
  - 一个更像“可执行助手”而不是“单轮回答器”的 Agent

- 完成定义：
  - 能规划、执行、验证并衡量效果

### Sprint 10 · DataSource 与平台化数据能力

- 优先级：`Later`
- 对应阶段：
  - `P5`
- 目标：
  - 把数据层从 MVP HTTP 升级到平台化能力

- 任务清单：
  - [ ] OpenAPI / JSON Schema 导入
  - [ ] REST / GraphQL / SQL / RPC DataSource
  - [ ] Secret 管理
  - [ ] Mock / Fixture
  - [ ] Query Cache 策略增强
  - [ ] Webhook / Gateway

- 涉及目录：
  - `packages/protocol`
  - `packages/runtime-core`
  - `packages/tool-core`
  - `packages/storage`
  - `apps/web/src/app/api`

- 输出物：
  - 可扩展的数据接入层

- 完成定义：
  - 数据能力不再局限于 demo API

### Sprint 11 · 插件生态基础

- 优先级：`Later`
- 对应阶段：
  - `P6`
- 目标：
  - 建立 Feature / Plugin 的正式扩展通道

- 任务清单：
  - [ ] feature 依赖 / 冲突 / 迁移
  - [ ] plugin manifest
  - [ ] plugin 安装 / 启停 / 隔离
  - [ ] capability / marketplace 元数据

- 涉及目录：
  - `packages/protocol`
  - `packages/document-core`
  - `packages/tool-core`
  - `packages/capability-core`

- 输出物：
  - 可持续扩展的能力生态基础

- 完成定义：
  - 内建 feature 与后续插件走同一扩展通道

### Sprint 12 · 工程化与产品化收口

- 优先级：`Later`
- 对应阶段：
  - `P7`
  - `P8`
  - `P10`
  - `P11`
- 目标：
  - 建立发布、质量、工作区与开放能力的长期地基

- 任务清单：
  - [ ] Contract Tests / Visual Regression / E2E
  - [ ] CI/CD / Preview Deployment
  - [ ] Storybook / 组件实验场
  - [ ] Workspace / Auto Save / Trash / Snapshot
  - [ ] Logging / Metrics / Error Tracking
  - [ ] CLI / SDK / Embed / 文档体系

- 涉及目录：
  - 根目录工程配置
  - `apps/web`
  - `packages/*`
  - `docs/design`

- 输出物：
  - 从“能做”走向“能长期维护、能开放”的工程体系

- 完成定义：
  - 具备可持续交付、可观测、可扩展的产品基础

---

## Backlog 执行规则

后续执行时建议遵循这几条：

1. 每次只选一个 Sprint 作为主目标。
2. 同一 Sprint 内优先按“协议 -> definition -> renderer -> tool -> sample -> test -> docs”顺序推进。
3. 如果发现某 Sprint 需要前置协议能力，先补协议，不要硬绕。
4. 每完成一个 Sprint，都要同步更新：
   - `README.md`
   - 本 roadmap
   - 对应设计文档
5. 未完成但已开始的任务，要在 Sprint 条目下补充“当前进度 / blocker”。
