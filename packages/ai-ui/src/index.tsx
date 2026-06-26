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
import type { FormEvent, PropsWithChildren, ReactNode } from 'react'

export function Conversation({ children }: PropsWithChildren) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
      {children}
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
    return <p className="m-0 whitespace-pre-wrap leading-relaxed">{part.text}</p>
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
