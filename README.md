# Pooka

> 像小精灵一样，通过自然语言构建和维护标准化前端页面。

Pooka 是一个面向 AI 的页面生成与运行框架。AI 通过稳定、受约束的 Tool 创建和修改页面，内核负责校验、事务、运行时状态和渲染。

## Quickstart

环境要求：

- Node.js 22+
- pnpm 10+

安装依赖并启动开发服务：

```bash
pnpm install
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)。

当前页面演示了可运行的 CRUD 架构切片：

- PageDocument 驱动 React Renderer。
- DataTable、Form、Field、Dialog 等节点与 Feature 扩展。
- Query、Binding、EventBinding 和 RuntimeAction 协同工作。
- 新建用户后自动刷新列表、关闭 Dialog 并显示反馈。
- 文档事务支持校验、原子提交、Undo/Redo 和文件持久化。
- 右侧 Inspector 实时显示 PageDocument。

运行质量检查：

```bash
pnpm typecheck
pnpm test
pnpm build
```

或一次运行全部检查：

```bash
pnpm check
```

## Workspace

```text
apps/
└─ web/                    # Next.js 产品应用和 MVP 演示

packages/
├─ protocol/               # PageDocument、Patch、Diagnostic 等协议
├─ document-core/          # Registry、校验、事务与文档历史
├─ renderer-react/         # React Node/Feature Renderer
├─ runtime-core/           # Runtime Store、Action、Binding 与 Data
├─ capability-core/        # Capability 与 Policy 门禁
├─ tool-core/              # Design/Runtime/Query Tool Gateway
└─ storage/                # StorageAdapter 与文件系统实现

docs/design/               # 项目架构与程序设计
```

## MVP 进度

当前阶段：**M8 — MVP 质量门禁**

### M1 · 工程与 Document 基础

- [x] pnpm + Turborepo Monorepo
- [x] Next.js App Router + React 19
- [x] UnoCSS `presetWind4`
- [x] PageDocument TypeScript 类型与 Zod Schema
- [x] Page、DataTable、TableColumn AST
- [x] 基础 DocumentTransaction
- [x] DataTable/TableColumn 结构与语义校验
- [x] React Renderer 与 TanStack Table
- [x] FileSystemStorageAdapter
- [x] Typecheck、单元测试和生产构建

### M2 · Registry、Feature 与文档历史

- [x] Node Definition Registry
- [x] 内置 Page/DataTable/TableColumn 定义
- [x] Feature Definition Registry
- [x] Feature add/update/remove PatchOperation
- [x] `table.pagination` Config 校验
- [x] `table.pagination` Renderer 与运行状态
- [x] `table.sorting`
- [x] `table.filter`
- [x] `table.rowActions`
- [x] Transaction inverse operation
- [x] Undo/Redo History
- [x] PageDocument 文件持久化 Route Handler

### M3 · CRUD 节点与 Renderer

- [x] Stack
- [x] Grid
- [x] Section
- [x] Heading/Text
- [x] Button
- [x] Form
- [x] Field：text/textarea/number/select/boolean/date/datetime
- [x] Dialog
- [x] 节点 Renderer 与基础交互

### M4 · Runtime 与 Data

- [x] Runtime Store 与 Mutation
- [x] UIEvent
- [x] RuntimeAction Registry/Runner
- [x] EventBinding
- [x] DataSource 与 QueryDefinition
- [x] TanStack Query Adapter
- [x] Binding 与受限 ValueExpression
- [x] Form 校验、提交、刷新列表、关闭 Dialog 闭环

### M5 · Tool 与 Capability

- [x] Tool Registry/Gateway/Result
- [x] 参数 Zod 校验
- [x] Capability 与 Policy 强制检查
- [x] ContextQuery
- [x] `page.createCrud`
- [x] `page.updateTitle`
- [x] Table Column Tool
- [x] Table Feature Tool
- [x] Form Field Tool
- [x] Dialog Runtime Tool

### M6 · AI Chat

- [x] Pooka ChatMessage 与 AgentContext
- [x] Vercel AI SDK Adapter
- [x] `/api/chat` Streaming Route Handler
- [x] Context Resolver 与 Page Summary
- [x] AI Elements Chat UI
- [x] Tool pending/running/success/error UI
- [x] 高风险 Tool 确认
- [x] Stop/Retry

### M7 · Editor 与 Preview

- [x] Chat/Preview/Inspector Resizable Layout
- [x] iframe Preview 与 typed postMessage
- [x] Document Inspector
- [x] Transaction Diff
- [x] Undo/Redo UI
- [x] 文档导入/导出

### M8 · MVP 质量门禁

- [ ] Core Unit Tests
- [ ] Renderer/Runtime Component Tests
- [ ] Tool Integration Tests
- [ ] Storage Tests
- [ ] Playwright CRUD E2E
- [ ] Playwright AI Tool Flow E2E
- [ ] UnoCSS/shadcn/AI Elements 截图兼容测试
- [ ] `pnpm check` 全部通过

### M9 · MVP 交付

- [ ] Quickstart 与环境变量文档
- [ ] 架构文档与实现一致性复核
- [ ] 完整 MVP 演示流程
- [ ] MVP 限制与已知问题
- [ ] MVP 完成后的项目全景 Todo List

## 下一阶段

当前优先级：

1. 补齐 Renderer、Runtime、Tool 与 Storage 自动化测试。
2. 建立 Playwright CRUD 与 AI Tool E2E。
3. 增加 UnoCSS、AI UI 和编辑器布局截图兼容检查。
4. 保持 `pnpm check` 全部通过。

## Design

项目架构、协议和工程设计统一维护在：

### [进入 Pooka 设计文档](./docs/design/README.md)
