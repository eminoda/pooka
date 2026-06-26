'use client'

import type { UIMessage, UIMessagePart } from 'ai'
import { Button } from '@pooka/ui/components/button'
import { Textarea } from '@pooka/ui/components/textarea'
import {
  Bot,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Send,
  Square,
  User,
  Wrench,
} from 'lucide-react'
import {
  type FormEvent,
  type PropsWithChildren,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

export function Conversation({ children }: PropsWithChildren) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const tailRef = useRef<HTMLDivElement>(null)
  const [stickToBottom, setStickToBottom] = useState(true)

  useEffect(() => {
    if (!stickToBottom) return
    tailRef.current?.scrollIntoView({ block: 'end' })
  }, [children, stickToBottom])

  return (
    <div
      className="min-h-0 flex-1 overflow-y-auto"
      onScroll={() => {
        const viewport = viewportRef.current
        if (!viewport) return
        const distanceToBottom =
          viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
        setStickToBottom(distanceToBottom < 72)
      }}
      ref={viewportRef}
    >
      <div className="flex min-h-full flex-col gap-3 p-3">
        {children}
        <div ref={tailRef} />
      </div>
    </div>
  )
}

export function Message({
  message,
  onConfirmTool,
}: {
  message: UIMessage
  onConfirmTool?: (toolName: string, input: unknown) => void
}) {
  const assistant = message.role === 'assistant'
  return (
    <article
      className={`flex gap-2 ${assistant ? 'items-start' : 'items-start flex-row-reverse'}`}
    >
      <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
        {assistant ? <Bot size={14} /> : <User size={14} />}
      </span>
      <div
        className={`min-w-0 max-w-[88%] rounded-xl px-3 py-2 text-sm ${
          assistant
            ? 'border border-border bg-surface'
            : 'bg-primary text-primary-foreground'
        }`}
      >
        {message.parts.map((part, index) => (
          <MessagePart
            key={`${message.id}_${index}`}
            part={part}
            {...(onConfirmTool ? { onConfirmTool } : {})}
          />
        ))}
      </div>
    </article>
  )
}

function MessagePart({
  part,
  onConfirmTool,
}: {
  part: UIMessagePart<any, any>
  onConfirmTool?: (toolName: string, input: unknown) => void
}) {
  if (part.type === 'text') {
    return <RichTextMessage text={part.text} />
  }
  if (part.type === 'reasoning') {
    return (
      <details className="text-xs text-muted-foreground">
        <summary>思考过程</summary>
        <p>{part.text}</p>
      </details>
    )
  }
  if (part.type === 'dynamic-tool' || part.type.startsWith('tool-')) {
    return (
      <ToolInvocation
        part={part}
        {...(onConfirmTool ? { onConfirmTool } : {})}
      />
    )
  }
  return null
}

function RichTextMessage({ text }: { text: string }) {
  const segments = useMemo(
    () => parseMessageSegments(text),
    [text],
  )

  return (
    <div className="space-y-3">
      {segments.map((segment, index) =>
        segment.type === 'text'
          ? (
            <p
              className="m-0 whitespace-pre-wrap leading-relaxed"
              key={`text_${index}`}
            >
              {segment.text}
            </p>
          )
          : (
            <CodeBlock
              code={segment.code}
              key={`code_${index}`}
              {...(segment.language ? { language: segment.language } : {})}
            />
          ))}
    </div>
  )
}

function CodeBlock({
  code,
  language,
}: {
  code: string
  language?: string
}) {
  const lines = code.split('\n')
  const collapsible = lines.length > 12
  const [expanded, setExpanded] = useState(!collapsible)

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex items-center gap-2 border-b border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">
          {language || 'code'}
        </span>
        <span>{lines.length} lines</span>
        <div className="ml-auto flex items-center gap-2">
          {collapsible ? (
            <Button
              onClick={() => setExpanded((value) => !value)}
              size="sm"
              type="button"
              variant="ghost"
            >
              {expanded ? '收起' : '展开'}
            </Button>
          ) : null}
          <Button
            onClick={() => void navigator.clipboard.writeText(code)}
            size="sm"
            type="button"
            variant="ghost"
          >
            复制
          </Button>
        </div>
      </div>
      <pre
        className={`m-0 overflow-x-auto p-3 text-xs leading-6 ${
          expanded ? 'max-h-none' : 'max-h-70 overflow-y-auto'
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  )
}

function ToolInvocation({
  part,
  onConfirmTool,
}: {
  part: Record<string, any>
  onConfirmTool?: (toolName: string, input: unknown) => void
}) {
  const state = String(part.state ?? 'input-streaming')
  const toolName =
    part.type === 'dynamic-tool'
      ? String(part.toolName)
      : String(part.type).replace(/^tool-/, '')
  const status: Record<string, ReactNode> = {
    'input-streaming': <LoaderCircle className="animate-spin" size={14} />,
    'input-available': <Wrench size={14} />,
    'output-available': <CheckCircle2 size={14} />,
    'output-error': <CircleAlert size={14} />,
  }
  const confirmationRequired =
    part.output?.error?.code === 'TOOL_CONFIRMATION_REQUIRED'
  return (
    <div className="my-1 rounded-lg border border-border bg-muted p-2 text-xs text-foreground">
      <div className="flex items-center gap-2 font-medium">
        {status[state] ?? <Wrench size={14} />}
        <span>{toolName}</span>
        <span className="ml-auto text-muted-foreground">{state}</span>
      </div>
      {part.errorText ? (
        <p className="mb-0 text-destructive">{String(part.errorText)}</p>
      ) : null}
      {confirmationRequired && onConfirmTool ? (
        <Button
          className="mt-2"
          onClick={() => onConfirmTool(toolName, part.input)}
          size="sm"
          variant="destructive"
        >
          确认执行高风险操作
        </Button>
      ) : null}
    </div>
  )
}

type MessageSegment =
  | {
    type: 'text'
    text: string
  }
  | {
    type: 'code'
    code: string
    language: string | undefined
  }

function parseMessageSegments(text: string): MessageSegment[] {
  const segments: MessageSegment[] = []
  const matcher = /```([\w-]+)?\n?([\s\S]*?)```/g
  let lastIndex = 0

  for (const match of text.matchAll(matcher)) {
    const index = match.index ?? 0
    const raw = match[0]
    const language = match[1]
    const code = match[2] ?? ''
    if (index > lastIndex) {
      const value = text.slice(lastIndex, index).trim()
      if (value) segments.push({ type: 'text', text: value })
    }
    segments.push({
      type: 'code',
      code: code.trimEnd(),
      language,
    })
    lastIndex = index + raw.length
  }

  if (lastIndex < text.length) {
    const value = text.slice(lastIndex).trim()
    if (value) segments.push({ type: 'text', text: value })
  }

  return segments.length
    ? segments
    : [{ type: 'text', text }]
}

interface PromptInputProps {
  value: string
  onChange(value: string): void
  onSubmit(): void
  onStop(): void
  disabled?: boolean
  streaming?: boolean
}

export function PromptInput({
  value,
  onChange,
  onSubmit,
  onStop,
  disabled,
  streaming,
}: PromptInputProps) {
  function submit(event: FormEvent) {
    event.preventDefault()
    if (value.trim() && !disabled) onSubmit()
  }
  return (
    <form className="border-t border-border p-3" onSubmit={submit}>
      <Textarea
        className="min-h-22 resize-none"
        onChange={(event) => onChange(event.target.value)}
        placeholder="描述你想修改的页面…"
        value={value}
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">支持流式 Tool</span>
        {streaming ? (
          <Button
            onClick={onStop}
            size="sm"
            variant="secondary"
          >
            <Square size={13} />
            停止
          </Button>
        ) : (
          <Button
            disabled={disabled || !value.trim()}
            size="sm"
            type="submit"
          >
            <Send size={13} />
            发送
          </Button>
        )}
      </div>
    </form>
  )
}
