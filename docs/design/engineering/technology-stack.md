# 技术栈与工程约束

## 1. 已确定的技术栈

```text
React
Next.js App Router
TypeScript
Vercel AI SDK
AI Elements
shadcn/ui
UnoCSS + presetWind4
TanStack Query / Table / Form
Zod
Shiki
react-resizable-panels
Vitest + Testing Library + Playwright
pnpm + Turborepo
```

MVP 暂不引入：

```text
Authentication
Database / ORM
Observability Platform
Error Tracking Platform
Microservices
GraphQL
Edge Runtime
```

## 2. Next.js 职责

Next.js 负责：

- 产品页面、Workspace 和 Editor Shell。
- Server Component 的初始只读数据加载。
- Client Component 的聊天、编辑器和预览交互。
- Route Handler 的 AI Streaming 和文件存储入口。
- 静态资源和公开导出文件。

Next.js 不负责定义 Pooka 核心业务协议。

推荐边界：

```text
Route Handler
→ AI SDK Adapter
→ Agent Runtime
→ Tool Gateway
→ Kernel
→ ToolResult
→ AI SDK Stream
```

核心 Tool Handler 不接受 `NextRequest`，不返回 `NextResponse`。

## 3. Server 与 Client Component

默认使用 Server Component，仅在以下场景声明 `"use client"`：

- 浏览器事件。
- Hook 和本地交互状态。
- AI Chat Stream。
- Resizable Panels。
- Runtime Renderer。
- iframe 通信。

`"use client"` 应尽量位于功能边界，而不是放在根 Layout。

推荐结构：

```text
WorkspacePage                 Server
└─ EditorBootstrap            Server
   └─ EditorShell             Client
      ├─ ChatPanel            Client
      ├─ PreviewPanel         Client
      └─ InspectorPanel       Client
```

## 4. AI SDK 与 AI Elements

Vercel AI SDK 是外部模型和流式协议 Adapter，不是 Pooka Kernel。

必须建立内部类型：

```ts
interface AgentRequest {}
interface AgentContext {}
interface ChatMessage {}
interface ToolCall {}
interface ToolResult {}
```

只在 `ai-sdk-adapter` 中转换：

```text
Pooka ChatMessage ↔ AI SDK UIMessage
Pooka ToolDefinition ↔ AI SDK Tool
Pooka AgentStream ↔ AI SDK Data Stream
```

禁止把 `UIMessage` 直接作为长期文件存储格式。

AI Elements 放在 `packages/ai-ui` 中封装。shadcn 官方 CLI 安装的本地组件源码放在 `packages/ui/src/components`，作为 Editor Shell、React Renderer 和 AI UI 的共享 UI 层。业务页面不应散落直接修改的第三方组件副本，以便后续统一升级和兼容处理。

## 5. UnoCSS 全栈策略

UnoCSS 作为唯一 Utility CSS 引擎，覆盖：

- Next.js Server/Client Components。
- `packages/ui/src/components` 中由 shadcn 官方 CLI 安装的本地组件源码。
- AI Elements 源码。
- Editor Shell。
- React Renderer。
- Preview。

推荐 Preset：

```ts
import {
  defineConfig,
  presetIcons,
  presetTypography,
  presetWind4,
} from 'unocss'

export default defineConfig({
  presets: [
    presetWind4(),
    presetIcons(),
    presetTypography(),
  ],
})
```

Next.js 使用 PostCSS 集成加载 UnoCSS。PostCSS 只是 Next.js 构建接入方式，UnoCSS 仍然按照 extractor、rules 和 preset 按需生成样式。

当前 Next.js 15 的 PostCSS 配置加载器使用 CommonJS `require` 加载插件，而 `@unocss/postcss` 的 CommonJS 入口导出为 `{ default }`。工程通过 `apps/web/postcss-unocss.cjs` 做一层最小兼容桥接：

```js
module.exports = require('@unocss/postcss').default
```

该文件只修正模块导出形状，不改变 UnoCSS 配置或生成逻辑。升级 Next.js 或 UnoCSS 时必须重新验证是否仍需要此桥接。

### 5.1 类名提取约束

禁止运行时拼接不可静态分析的完整类名：

```tsx
// 禁止
<div className={`bg-${color}-500`} />
```

使用静态映射：

```ts
const colorClasses = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
} as const
```

框架生成的动态 class 必须通过：

- 静态映射。
- safelist。
- 自定义 extractor。
- 自定义 rule。

### 5.2 shadcn/ui 与 AI Elements 兼容门禁

`presetWind4` 目标是兼容 Tailwind/Wind 风格 utility，但不能假设和 Tailwind CSS 的所有插件、指令及边缘行为永久完全一致。

每次新增或升级 shadcn/ui、AI Elements 后必须运行：

```text
typecheck
production build
component smoke tests
Playwright screenshot tests
```

出现不兼容时优先：

1. 用 Pooka UnoCSS rule 补齐 utility。
2. 用静态 CSS 补齐复杂样式。
3. 在 `packages/ui`/`packages/ai-ui` 封装层修复。
4. 不在业务页面中散点修补。

## 6. Design Token

Design Token 使用语义化 CSS Variables：

```css
:root {
  --background: ...;
  --foreground: ...;
  --primary: ...;
  --primary-foreground: ...;
  --border: ...;
  --radius: ...;
}
```

`packages/design-tokens` 负责：

- Token 类型定义。
- 默认主题。
- 主题序列化。
- CSS Variables 生成。

`packages/unocss-preset-pooka` 负责把语义 Token 映射为 utility 和 shortcuts。组件不能直接依赖品牌色值。

## 7. TanStack 分工

| 能力 | 所有者 |
| --- | --- |
| 服务端数据、缓存、失效 | TanStack Query |
| Table Headless 行为 | TanStack Table |
| Form Headless 行为 | TanStack Form |
| Pooka PageDocument | document-core |
| Pooka RuntimeState | runtime-core |
| 编辑器临时 UI | 小型 Zustand Store，可选 |

不得把同一份服务端数据同时复制进 TanStack Query、Zustand 和 RuntimeState。

## 8. 代码展示与布局

- Shiki：服务端优先完成代码高亮；流式未完成代码可以先展示纯文本，消息完成后再高亮。
- `react-resizable-panels`：用于 Chat、Preview、Inspector 面板布局。
- 面板尺寸属于本地 UI 偏好，MVP 可保存在 `localStorage`。

## 9. 测试策略

### Vitest

- Document Transaction。
- Node/Feature Validation。
- Tool Handler。
- Capability/Policy。
- Storage Adapter。
- UnoCSS 自定义 Rules。

### Testing Library

- Chat Tool 状态。
- Inspector 交互。
- Renderer 节点事件。
- Runtime Action 链。

### Playwright

- 完整 CRUD 生成流程。
- AI Tool Call 流。
- iframe Preview。
- Undo/Redo。
- shadcn/ui 与 AI Elements 截图兼容。

MVP 不要求高覆盖率数字，优先覆盖核心协议和主验收流程。

## 10. Runtime 选择

AI、文件读写和 Tool 执行使用 Node.js Runtime。MVP 不使用 Edge Runtime，因为本地文件系统、部分 SDK 和长任务需要完整 Node.js 能力。
