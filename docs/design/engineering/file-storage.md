# MVP 文件存储规范

## 1. 目标

MVP 暂不引入数据库。项目、PageDocument 和 Conversation 使用服务端文件系统临时保存，但业务层只能依赖 `StorageAdapter`，不能直接调用 `fs`。

## 2. 目录

```text
.data/
├─ projects/
│  └─ {projectId}.json
├─ documents/
│  └─ {documentId}.json
├─ conversations/
│  └─ {conversationId}.json
└─ history/
   └─ {documentId}/
      └─ {revision}.json
```

`.data/` 必须加入 `.gitignore`。

`public/` 只允许保存明确公开的内容：

```text
public/generated/
├─ previews/
└─ exports/
```

禁止在 `public/` 保存：

- PageDocument 源文件。
- 聊天记录。
- Tool Call。
- Secret。
- 未公开的用户上传文件。

## 3. Storage Adapter

```ts
interface StorageAdapter {
  read<T>(key: StorageKey): Promise<T | null>
  write<T>(key: StorageKey, value: T): Promise<void>
  remove(key: StorageKey): Promise<void>
  list(prefix: StoragePrefix): Promise<StorageEntry[]>
}
```

首期实现：

```text
FileSystemStorageAdapter
```

未来可以替换：

```text
DatabaseStorageAdapter
ObjectStorageAdapter
```

上层 Tool、Kernel 和 Agent Runtime 不感知具体实现。

## 4. Key 安全

Storage Key 必须由服务端构造，不接受用户提交的任意路径：

```ts
type StorageKey =
  | { type: 'project'; id: string }
  | { type: 'document'; id: string }
  | { type: 'conversation'; id: string }
  | { type: 'history'; documentId: string; revision: number }
```

要求：

- ID 只允许安全字符。
- 使用 `path.resolve` 后校验最终路径仍在 `.data/` 内。
- 禁止 `..`、绝对路径和符号链接逃逸。
- 不把文件路径直接返回客户端。

## 5. 写入一致性

文件写入采用临时文件加原子替换：

```text
serialize
→ validate
→ write temporary file
→ fsync when appropriate
→ atomic rename
```

避免进程中断产生半个 JSON 文件。

同一 Document 的写入必须根据 `revision` 检查冲突。MVP 可以使用进程内互斥锁；它只保证单实例运行，不声称支持多实例并发。

## 6. 数据格式

每个文件包含 envelope：

```ts
interface StoredRecord<T> {
  formatVersion: number
  id: string
  createdAt: string
  updatedAt: string
  data: T
}
```

读取流程：

```text
read JSON
→ Zod validate envelope
→ migrate format
→ validate domain data
→ return
```

不得静默接受损坏数据。

## 7. Conversation 存储

Conversation 保存 Pooka 自己的消息模型，不直接保存 AI SDK `UIMessage`：

```ts
interface ConversationRecord {
  id: string
  projectId: string
  messages: ChatMessage[]
  createdAt: string
  updatedAt: string
}
```

Tool Call 与 Tool Result 应保留关联 ID，便于恢复聊天和审计。

## 8. 部署限制

本地文件存储只适用于：

- 本地开发。
- 单实例演示。
- 可接受重启或重新部署后数据丢失的 MVP 环境。

在 Serverless/Vercel 部署中，本地文件系统可能只读、短暂或不跨实例共享，因此不能承诺持久化。需要公开演示时可以：

- 使用内存/文件数据并明确提示临时性。
- 提供导入/导出 JSON。
- 后续再实现对象存储或数据库 Adapter。

## 9. Route Handler

建议服务端接口：

```text
GET    /api/projects/:id
PUT    /api/projects/:id
GET    /api/documents/:id
PUT    /api/documents/:id
GET    /api/conversations/:id
POST   /api/chat
```

Route Handler 负责 HTTP、Zod 输入校验和错误映射；Storage Adapter 负责文件操作；Kernel 负责业务一致性。三者不得混在一个文件中。
