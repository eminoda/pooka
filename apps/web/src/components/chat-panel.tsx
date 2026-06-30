'use client'

import { Conversation, Message, PromptInput } from '@pooka/ai-ui'
import type { AgentSelectionInput, RecentChangeInput } from '@pooka/agent-core'
import type { Diagnostic, PageDocument, ToolResult } from '@pooka/protocol'
import { Button } from '@pooka/ui/components/button'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { RotateCcw, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

interface ChatPanelProps {
  document: PageDocument
  selection?: AgentSelectionInput
  diagnostics?: Diagnostic[]
  recentChanges?: RecentChangeInput[]
  onDocumentChange(document: PageDocument): void
}

export function ChatPanel({
  document,
  selection,
  diagnostics,
  recentChanges,
  onDocumentChange,
}: ChatPanelProps) {
  const [input, setInput] = useState('')
  const documentRef = useRef(document)
  const selectionRef = useRef(selection)
  const diagnosticsRef = useRef(diagnostics)
  const recentChangesRef = useRef(recentChanges)
  documentRef.current = document
  selectionRef.current = selection
  diagnosticsRef.current = diagnostics
  recentChangesRef.current = recentChanges
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        prepareSendMessagesRequest({ messages }) {
          return {
            body: {
              messages,
              document: documentRef.current,
              selection: selectionRef.current,
              diagnostics: diagnosticsRef.current,
              recentChanges: recentChangesRef.current,
              messageCount: messages.length,
            },
          }
        },
      }),
    [],
  )
  const { messages, sendMessage, regenerate, stop, status, error } = useChat({
    transport,
  })

  useEffect(() => {
    const next = findLatestDocument(messages)
    if (next && next.revision > documentRef.current.revision) {
      onDocumentChange(next)
    }
  }, [messages, onDocumentChange])

  const streaming = status === 'submitted' || status === 'streaming'

  return (
    <section className="panel-surface flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Sparkles className="text-primary" size={16} />
        <div>
          <h2 className="m-0 text-sm font-semibold">Pooka Chat</h2>
          <p className="m-0 text-xs text-muted-foreground">
            自然语言 → ToolGateway → PageDocument
          </p>
        </div>
        {messages.length ? (
          <Button
            className="ml-auto"
            onClick={() => regenerate()}
            size="icon"
            title="重试最后一次回答"
            variant="secondary"
          >
            <RotateCcw size={14} />
          </Button>
        ) : null}
      </header>
      <Conversation>
        {messages.length === 0 ? (
          <div className="m-auto max-w-60 text-center text-sm text-muted-foreground">
            试试输入“添加手机号列”或“标题修改为客户管理”。
          </div>
        ) : (
          messages.map((message) => (
            <Message
              key={message.id}
              message={message}
              onConfirmTool={async (tool, args) => {
                const response = await fetch('/api/tools/execute', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({
                    tool,
                    args,
                    document: documentRef.current,
                  }),
                })
                const result = (await response.json()) as ToolResult<{
                  document?: PageDocument
                }>
                if (result.ok && result.data?.document) {
                  onDocumentChange(result.data.document)
                }
              }}
            />
          ))
        )}
        {error ? (
          <p className="m-0 rounded-lg bg-red-50 p-2 text-xs text-destructive">
            {error.message}
          </p>
        ) : null}
      </Conversation>
      <PromptInput
        disabled={streaming}
        onChange={setInput}
        onStop={stop}
        onSubmit={() => {
          const text = input.trim()
          if (!text) return
          setInput('')
          void sendMessage({ text })
        }}
        streaming={streaming}
        value={input}
      />
    </section>
  )
}

function findLatestDocument(messages: UIMessage[]): PageDocument | undefined {
  for (const message of [...messages].reverse()) {
    for (const part of [...message.parts].reverse()) {
      if (
        part.type === 'dynamic-tool' ||
        part.type.startsWith('tool-')
      ) {
        const toolPart = part as unknown as {
          state: string
          output?: unknown
        }
        if (toolPart.state !== 'output-available') continue
        const result = toolPart.output as ToolResult<{
          document?: PageDocument
        }>
        if (result.ok && result.data?.document) return result.data.document
      }
    }
  }
  return undefined
}
