# Pooka 设计文档

本目录是 Pooka 项目架构与程序设计的唯一文档入口。

根目录 `README.md` 只负责介绍项目并链接到这里。所有架构决策、核心协议、运行时模型、扩展机制和工程约束均维护在本目录及其子目录中。

## 1. 阅读顺序

建议按照以下顺序阅读：

1. [总体架构](./architecture/system-overview.md)
2. [PageDocument 与事务](./architecture/page-document.md)
3. [Runtime、Event、Action 与 Data](./architecture/runtime-and-data.md)
4. [Node、Capability、Feature 与 Plugin](./architecture/extensions.md)
5. [Tool API](./protocols/tool-api.md)
6. [Runtime State 与 Mutation](./protocols/runtime-state.md)
7. [技术栈与工程约束](./engineering/technology-stack.md)
8. [MVP 文件存储](./engineering/file-storage.md)
9. [MVP 实现一致性复核](./implementation-status.md)
10. [MVP 后项目全景 Roadmap](./roadmap/product-roadmap.md)

## 2. 目录职责

```text
docs/design/
├─ README.md
├─ implementation-status.md   # 设计与 MVP 实现的一致性复核
├─ architecture/
│  ├─ system-overview.md       # 分层、依赖方向、数据所有权和安全边界
│  ├─ page-document.md         # AST、Node、Patch、Transaction、版本迁移
│  ├─ runtime-and-data.md      # Event、RuntimeAction、Query、Binding
│  └─ extensions.md            # Node、Feature、Plugin、Capability
├─ protocols/
│  ├─ tool-api.md              # AI 可调用的 Tool 协议
│  └─ runtime-state.md         # RuntimeState 与 Mutation 协议
├─ engineering/
   ├─ technology-stack.md      # Next.js、AI SDK、UnoCSS、TanStack 与测试
   └─ file-storage.md          # MVP 服务端文件存储
└─ roadmap/
   └─ product-roadmap.md       # MVP 后项目全景 Todo List
```

### architecture

记录跨模块、长期稳定的系统设计：

- 系统分层与依赖方向。
- PageDocument 和 RuntimeState 的边界。
- Transaction、Action、Query 和 Binding。
- Node、Feature、Plugin 和 Capability。

### protocols

记录需要由代码直接实现和校验的公共协议：

- Tool Definition、Tool Call 和 Tool Result。
- RuntimeState、Mutation 和 React Runtime Adapter。

协议文档中的 TypeScript 接口最终应在 `packages/protocol` 中由 TypeScript 类型和 Zod Schema 共同实现。

### engineering

记录首期工程选择和可替换基础设施：

- React、Next.js、Vercel AI SDK、AI Elements。
- shadcn/ui、UnoCSS、TanStack。
- 测试策略。
- MVP 文件存储及未来 Adapter 替换边界。

## 3. 核心决策摘要

```text
AI
→ Tool Gateway
→ PookaOperation
→ Kernel
→ PageDocument / RuntimeState / QueryCache
→ React Renderer
```

- AI 只调用 Tool，不直接操作 AST、Patch 或 State。
- `PageDocument` 是页面设计态唯一真相。
- `RuntimeState` 是页面实例的临时运行态真相。
- 服务端数据由 QueryCache 管理。
- PageDocument 只能通过原子 `DocumentTransaction` 修改。
- Runtime 使用 `UIEvent → RuntimeAction → Effect/Mutation`。
- DataTable 的列使用独立 `TableColumn` AST 子节点。
- 可选组件能力使用 Feature，不通过大量 boolean props 或组合组件表达。
- Plugin 是 Node、Feature、Tool、Action 和 Renderer 定义的交付载体。
- React + Next.js 是首期实现，核心协议保持框架无关。
- UnoCSS 是全项目 Utility CSS 引擎。
- MVP 使用服务端文件系统临时存储，不引入认证和数据库。

## 4. MVP 实施顺序

1. 建立 Monorepo、Next.js 和基础工程配置。
2. 实现 `packages/protocol` 的类型、Zod Schema、Diagnostic 和错误码。
3. 实现 PageDocument、Node Registry 和版本迁移。
4. 实现 Document Transaction、校验和 Undo/Redo。
5. 实现 Page、DataTable 和 TableColumn。
6. 实现 React Renderer 与 iframe Preview。
7. 实现 Tool Gateway 和首批 Design Tool。
8. 接入 Vercel AI SDK、AI Elements 和 Context Resolver。
9. 实现 RuntimeAction、DataSource、Query 和 Binding。
10. 实现 Form、Dialog 和完整 CRUD 闭环。

## 5. 文档维护规则

- 架构或协议变化必须同步更新对应文档。
- 不在根 `README.md` 复制设计正文。
- 不在多个文档重复定义同一个接口；其他文档应链接到其所有者。
- 文件名统一使用英文 kebab-case。
- 文档标题和正文使用中文，代码标识符保持英文。
- 尚未决定的内容必须明确标记为“延后决定”，不能伪装成已确定方案。
- 实现与文档不一致时，应先确认是修改实现还是更新架构，而不是静默偏离。
