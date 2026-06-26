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

不配置模型密钥时，系统会启用本地 MVP Agent。接入真实模型时创建 `.env.local`：

```bash
# 直连 OpenAI 兼容接口（阿里云百炼、DeepSeek 等）
AI_API_KEY=your_provider_api_key
AI_BASE_URL=https://your-openai-compatible-endpoint/v1
AI_MODEL=qwen-plus
```

或通过 Vercel AI Gateway：

```bash
AI_API_KEY=your_vercel_ai_gateway_key
AI_MODEL=openai/gpt-4.1-mini
```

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
├─ ui/                     # shadcn 官方 CLI 安装的本地 UI 组件源码，供 Editor、Renderer、AI UI 复用
├─ runtime-core/           # Runtime Store、Action、Binding 与 Data
├─ capability-core/        # Capability 与 Policy 门禁
├─ tool-core/              # Design/Runtime/Query Tool Gateway
├─ agent-core/             # ChatMessage、AgentContext 与 Context Resolver
├─ ai-ui/                  # AI Elements 风格的聊天与 Tool 状态组件
└─ storage/                # StorageAdapter 与文件系统实现

docs/design/               # 项目架构与程序设计
```

## MVP 进度

当前阶段：**MVP 已完成**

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

- [x] Core Unit Tests
- [x] Renderer/Runtime Component Tests
- [x] Tool Integration Tests
- [x] Storage Tests
- [x] Playwright CRUD E2E
- [x] Playwright AI Tool Flow E2E
- [x] UnoCSS/shadcn/AI Elements 截图兼容测试
- [x] `pnpm check` 全部通过

### M9 · MVP 交付

- [x] Quickstart 与环境变量文档
- [x] 架构文档与实现一致性复核
- [x] 完整 MVP 演示流程
- [x] MVP 限制与已知问题
- [x] MVP 完成后的项目全景 Todo List

## 下一阶段

当前优先级：

1. 从全景 Roadmap 的 P1 产品化基础开始，建立正式工作区与持久化模型。
2. 扩充 P2 后管组件和标准页面模板。
3. 推进 P4 Agent 评测、上下文预算和属性级 Diff 确认。
4. 建立 P7 CI、Visual Regression 与发布自动化。

## MVP 演示流程

1. 运行 `pnpm dev`，打开编辑器。
2. 在 Preview 中点击“新增用户”，提交表单，验证列表刷新、Dialog 关闭与反馈消息。
3. 在 Chat 输入“添加手机号列”，观察 Tool 状态、revision、Transaction Diff 与 iframe Preview 同步更新。
4. 输入“删除邮箱列”，确认高风险 Tool 后再执行。
5. 使用顶部撤销、重做、保存、导入和导出操作验证文档生命周期。

## MVP 限制

- 默认文件存储和用户数据仅用于单机 MVP，不提供多用户并发、数据库事务和权限隔离。
- 未配置 `AI_API_KEY` 时只启用规则有限的本地 Agent；直连 OpenAI 兼容接口时还需要配置 `AI_BASE_URL`。
- 当前组件集聚焦标准 CRUD 页面，复杂图表、富文本、工作流和移动端编辑尚未纳入。
- Transaction Diff 当前展示变更节点 ID，后续会升级为属性级可视化差异。
- iframe Preview 为同源隔离，后续部署沙箱需要进一步收紧 CSP 与通信白名单。

MVP 完成后的完整建设计划见 [项目全景 Roadmap](docs/design/roadmap/product-roadmap.md)。

## Design

项目架构、协议和工程设计统一维护在：

### [进入 Pooka 设计文档](./docs/design/README.md)
