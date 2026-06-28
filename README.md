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

未配置模型密钥时，系统会启用本地 MVP Agent。接入真实模型时，在 `apps/web/.env.local` 中配置：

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

当前产品页支持：

- 示例入口：`/example/crud`
- 新建页面向导：输入标题与 `documentId` 后创建 PageDocument
- Editor / Preview / Inspector 三栏工作区
- Chat 驱动 Tool 修改 PageDocument
- CRUD 示例页、Dialog、Form、DataTable、Row Actions
- `edit -> 打开 dialog -> 自动回填表单`
- Undo / Redo、导入 / 导出、文档保存

运行质量检查：

```bash
pnpm typecheck
pnpm test
pnpm build
```

## Workspace

```text
apps/
└─ web/                    # Next.js 产品应用与 MVP 演示

packages/
├─ protocol/               # PageDocument、Patch、Diagnostic 等协议
├─ document-core/          # Registry、校验、事务、模板与文档历史
├─ renderer-react/         # React Node / Feature Renderer
├─ runtime-core/           # Runtime Store、Action、Binding 与数据闭环
├─ capability-core/        # Capability 与 Policy
├─ tool-core/              # Design / Runtime / Query Tool Gateway
├─ agent-core/             # ChatMessage、AgentContext、Context Resolver
├─ ai-ui/                  # 聊天 UI、Tool 状态、代码块展示
├─ ui/                     # shadcn 本地组件源码
└─ storage/                # StorageAdapter 与文件存储实现

docs/design/               # 架构与设计文档
```

## MVP 进度

当前阶段：**MVP 已完成，P1 页面搭建能力已完成**

### 已完成

- [x] pnpm + Turborepo Monorepo
- [x] Next.js App Router + React 19
- [x] UnoCSS `presetWind4`
- [x] PageDocument TypeScript 类型与 Zod Schema
- [x] DocumentTransaction、Undo / Redo、文件存储
- [x] React Renderer + TanStack Table / Query
- [x] Dialog、Form、Field、Section、Grid、Stack 等基础节点
- [x] 通用 Tool：`node` / `action` / `query` / `binding` / `eventBinding`
- [x] 标准模板原语：`list` / `detail` / `create` / `edit`
- [x] 对外入口收敛为 `/example/crud`
- [x] Chat / Preview / Inspector Resizable Layout
- [x] Monaco Document Inspector（搜索 / 折叠）
- [x] Chat 滚动体验与代码块展开 / 收起
- [x] `table.rowActions -> edit -> dialog.open -> form.setValues`
- [x] TanStack Table 基础能力补齐：rowSelection / columnVisibility
- [x] TanStack Table Batch Actions：selection -> batchAction event
- [x] Advanced Search：基于 TanStack Form 的客户端多字段搜索
- [x] TanStack Form 基础接入：受控状态、required 校验、field error、submit lifecycle
- [x] Column Settings：列显隐、顺序调整、重置默认配置
- [x] Descriptions / Statistic / Card / Drawer / Tabs：基础节点与渲染
- [x] `pnpm typecheck` / `pnpm test` / `pnpm build`

## 下一阶段

当前优先级：

1. 推进 P2 的 L1 剩余项，优先完成 Navigation / Breadcrumb。
2. 继续完善 P4 Agent 的上下文、评测、Diff 预览与批量确认。
3. 建立 P7 CI、Visual Regression 与发布自动化。

说明：Authentication、组织、成员与 RBAC 已后移，待页面搭建系统稳定后再开展。

## MVP 演示流程

1. 运行 `pnpm dev`，进入 `/example/crud`。
2. 打开 `/users`，查看统一的 CRUD 业务示例。
3. 打开 `/playground/crud`，进入编辑器工作台。
4. 在 Chat 中输入“添加手机号列”等指令，观察 Tool、Preview 与 Inspector 同步变化。
5. 在 CRUD 演示中点击表格 `edit`，验证弹框打开与表单自动回填。

## MVP 限制

- 当前默认存储与用户数据仅用于单机 MVP，不提供多用户并发、数据库事务和权限隔离。
- 未配置 `AI_API_KEY` 时，只启用规则有限的本地 Agent。
- 当前组件集聚焦标准 CRUD 页面，复杂图表、富文本、工作流仍在后续阶段。
- Inspector 已支持代码查看体验，但属性级 Diff Viewer 仍未完成。

## Design

项目架构、协议和工程设计统一维护在：

### [进入 Pooka 设计文档](./docs/design/README.md)
## Update · 2026-06-27

- 已完成：
  - P2 L1：Navigation / Breadcrumb 基础壳层
  - 对外入口收敛为 `/example/crud`，移除旧的 `/templates*` 与 `/guide/new`
  - `/users` 主页面切换为完整 CRUD 示例
  - Table 高级搜索 URL query params 同步
  - Table server mode 查询参数透传：`q / page / pageSize / sortBy / sortDir`
  - Table Saved Views（本地持久化 filters / pagination / sorting / columns）
  - `/api/users` 支持搜索、筛选、排序、分页

- 当前 MVP Todo：
  - [x] `/example/crud` / `/playground/crud` / `/playground/[documentId]` / `/users*` 入口分工
  - [x] CRUD 主页面 + rowActions edit -> dialog -> form 回填
  - [x] TanStack Table：sorting / pagination / filter / selection / column visibility
  - [x] 高级搜索
  - [x] Saved Views
  - [x] Navigation / Breadcrumb
  - [ ] Inline Edit / Expandable Row
  - [ ] TanStack Form + Zod schema 级校验
  - [ ] DateRange / Upload / CodeEditor
  - [ ] Permission Boundary
  - [ ] Tree / TreeTable / Cascader

- 下一阶段：
  1. 继续完成 P2 L2 剩余能力
  2. 补齐更细的 CRUD 页面编排（detail / create / edit 的资源级联动）
  3. 开始推进 AI 编排能力与更完整的工具链验证
