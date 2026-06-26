# MVP 实现一致性复核

复核日期：2026-06-25。

## 已实现的架构边界

- PageDocument 是页面设计态唯一事实来源，不持有 React、请求或模型对象。
- Document Core 负责 Registry、Zod 校验、原子 Transaction、inverse operation 与 Undo/Redo。
- RuntimeState 与 PageDocument 分离，EventBinding 只触发受注册 RuntimeAction。
- DataSource、QueryDefinition、Binding 与 TanStack Query Adapter 已形成 CRUD 数据闭环。
- `node`、`action`、`query`、`binding`、`eventBinding` 通用 Tool 已落地，AI 不再局限于 CRUD 专用操作。
- `list`、`detail`、`create`、`edit` 标准页面模板已内置在 `document-core`。
- 首页已提供模板中心与新建页面向导，可从标准模板创建 PageDocument 后直接进入 Editor / Preview / Inspector 工作区。
- Design、Runtime、Query Tool 统一经过 ToolGateway、参数校验、Policy 与 Capability。
- 高风险 Tool 默认拒绝执行，只有显式确认后才可进入事务。
- AI SDK 只位于 Agent Adapter 和 Chat UI 边界，持久化模型使用 Pooka 自有 ChatMessage。
- Preview 通过 iframe 与 typed postMessage 隔离，编辑器不直接嵌入 Renderer 内部状态。
- MVP 文件存储位于服务端文件系统，不引入认证、数据库或外部可观测平台。

## MVP 工作区映射

| 设计职责 | 实现位置 |
| --- | --- |
| Protocol | `packages/protocol` |
| Document Kernel | `packages/document-core` |
| Runtime/Data | `packages/runtime-core` |
| Capability/Policy | `packages/capability-core` |
| Tool Gateway | `packages/tool-core` |
| Agent Context | `packages/agent-core` |
| AI UI | `packages/ai-ui` |
| UI Primitives | `packages/ui` |
| React Renderer | `packages/renderer-react` |
| File Storage | `packages/storage` |
| Next.js Product App | `apps/web` |

## 有意保留的 MVP 简化

- Plugin 目前只有协议设计，尚未提供安装、隔离和 Marketplace。
- 本地 Agent 只覆盖少量确定性命令；真实自然语言能力依赖 AI Gateway。
- Transaction Diff 目前是节点级摘要，不是属性级 Patch Viewer。
- Preview 使用同源 iframe；严格 sandbox、CSP 和跨域代理留到产品化阶段。
- Conversation 尚未持久化；Authentication、Database、Observability、Error Tracking 按 MVP 决策继续延后。
