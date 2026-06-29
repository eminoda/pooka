'use client'

import type { AgentContext } from '@pooka/agent-core'
import type { ASTNode, Diagnostic, PageDocument, PatchOperation } from '@pooka/protocol'
import { Button } from '@pooka/ui/components/button'
import { Checkbox } from '@pooka/ui/components/checkbox'
import { Input } from '@pooka/ui/components/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@pooka/ui/components/tabs'
import dynamic from 'next/dynamic'
import { useMemo, useState } from 'react'
import { DocumentOutline } from './document-outline'
import type {
  EditorSelectionState,
  EditorViewportState,
} from './playground-editor-state'

const MonacoEditor = dynamic(
  () => import('@monaco-editor/react'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Loading editor…
      </div>
    ),
  },
)

interface DocumentInspectorProps {
  document: PageDocument
  changedNodeIds: string[]
  selection: EditorSelectionState
  viewport: EditorViewportState
  selectedNode: ASTNode | undefined
  agentContext: AgentContext
  diagnostics: Diagnostic[]
  transactions: TransactionLogEntry[]
  checkpoints: CheckpointEntry[]
  onSelectNode(nodeId: string): void
  onHoverNode(nodeId: string | null): void
  onUpdateNodeProps(nodeId: string, changes: Record<string, unknown>): void
  onUpdateFeatureConfig(nodeId: string, featureType: string, config: Record<string, unknown>): void
  onCopyNode(nodeId: string): void
  onDeleteNode(nodeId: string): void
  onMoveNode(nodeId: string, direction: 'up' | 'down'): void
  onInsertTextNode(parentId: string): void
  onCreateCheckpoint(): void
}

export interface TransactionLogEntry {
  id: string
  reason: string
  source: string
  createdAt: string
  revision: number
  changedNodeIds: string[]
  operations: PatchOperation[]
}

export interface CheckpointEntry {
  id: string
  title: string
  revision: number
  createdAt: string
}

export function DocumentInspector({
  document,
  changedNodeIds,
  selection,
  viewport,
  selectedNode,
  agentContext,
  diagnostics,
  transactions,
  checkpoints,
  onSelectNode,
  onHoverNode,
  onUpdateNodeProps,
  onUpdateFeatureConfig,
  onCopyNode,
  onDeleteNode,
  onMoveNode,
  onInsertTextNode,
  onCreateCheckpoint,
}: DocumentInspectorProps) {
  const value = useMemo(
    () => JSON.stringify(document, null, 2),
    [document],
  )

  return (
    <aside className="panel-surface flex h-full min-h-0 flex-col overflow-hidden">
      <div className="border-b border-border px-4 py-3">
        <h2 className="m-0 text-sm font-semibold">
          Document Inspector
        </h2>
        <p className="m-0 mt-1 text-xs text-muted-foreground">
          Transaction Diff：{changedNodeIds.length
            ? changedNodeIds.join(', ')
            : '暂无变更'}
        </p>
        <p className="m-0 mt-1 text-xs text-muted-foreground">
          支持 Ctrl/Cmd + F 搜索，支持代码折叠。
        </p>
        <p className="m-0 mt-1 text-xs text-muted-foreground">
          Selection：{selection.selectedNodeId ?? '暂无选中'} · Hover：
          {selection.hoveredNodeId ?? '暂无'} · Focus：
          {selection.focusedPanel ?? '暂无'}
        </p>
        <p className="m-0 mt-1 text-xs text-muted-foreground">
          Viewport：{viewport.device} · Zoom {Math.round(viewport.zoom * 100)}%
        </p>
      </div>
      <Tabs className="border-b border-border px-3 py-3" defaultValue="outline">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="outline">Outline</TabsTrigger>
          <TabsTrigger value="page-document">Page Document</TabsTrigger>
        </TabsList>
        <TabsContent value="outline">
          <DocumentOutline
            changedNodeIds={changedNodeIds}
            document={document}
            onHoverNode={onHoverNode}
            onSelectNode={onSelectNode}
            selection={selection}
          />
        </TabsContent>
        <TabsContent value="page-document">
          <section className="rounded-lg border border-border">
            <div className="border-b border-border px-4 py-2">
              <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Page Document
              </h3>
              <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                JSON 只读视图
              </p>
            </div>
            <div className="h-72 overflow-hidden">
              <MonacoEditor
                height="100%"
                language="json"
                options={{
                  automaticLayout: true,
                  folding: true,
                  fontLigatures: true,
                  fontSize: 13,
                  lineNumbers: 'on',
                  minimap: { enabled: false },
                  padding: { top: 12, bottom: 12 },
                  readOnly: true,
                  renderLineHighlight: 'none',
                  roundedSelection: false,
                  scrollBeyondLastLine: false,
                  stickyScroll: { enabled: false },
                  wordWrap: 'on',
                }}
                theme="vs-light"
                value={value}
              />
            </div>
          </section>
        </TabsContent>
      </Tabs>
      <div className="grid max-h-[46vh] gap-3 overflow-auto border-b border-border p-3">
        <PropertiesPanel
          onCopyNode={onCopyNode}
          onDeleteNode={onDeleteNode}
          onInsertTextNode={onInsertTextNode}
          onMoveNode={onMoveNode}
          onUpdateFeatureConfig={onUpdateFeatureConfig}
          onUpdateNodeProps={onUpdateNodeProps}
          selectedNode={selectedNode}
        />
        <TimelinePanel
          checkpoints={checkpoints}
          onCreateCheckpoint={onCreateCheckpoint}
          transactions={transactions}
        />
        <ObservabilityPanel
          agentContext={agentContext}
          diagnostics={diagnostics}
          document={document}
          selectedNode={selectedNode}
          selection={selection}
          transactions={transactions}
        />
      </div>
    </aside>
  )
}

function PropertiesPanel({
  selectedNode,
  onUpdateNodeProps,
  onUpdateFeatureConfig,
  onCopyNode,
  onDeleteNode,
  onMoveNode,
  onInsertTextNode,
}: {
  selectedNode: ASTNode | undefined
  onUpdateNodeProps(nodeId: string, changes: Record<string, unknown>): void
  onUpdateFeatureConfig(nodeId: string, featureType: string, config: Record<string, unknown>): void
  onCopyNode(nodeId: string): void
  onDeleteNode(nodeId: string): void
  onMoveNode(nodeId: string, direction: 'up' | 'down'): void
  onInsertTextNode(parentId: string): void
}) {
  if (!selectedNode) {
    return (
      <section className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
        选择 AST Tree 或 Preview 中的节点后，可在这里编辑 props / features。
      </section>
    )
  }

  return (
    <section className="rounded-lg border border-border p-3">
      <div className="mb-3">
        <h3 className="m-0 text-sm font-semibold">属性面板</h3>
        <p className="m-0 mt-1 text-xs text-muted-foreground">
          {selectedNode.type} · {selectedNode.id}
        </p>
      </div>
      <div className="grid gap-2">
        {Object.entries(selectedNode.props).map(([key, value]) => (
          <PropEditor
            key={key}
            name={key}
            onChange={(nextValue) => onUpdateNodeProps(selectedNode.id, { [key]: nextValue })}
            value={value}
          />
        ))}
      </div>
      {selectedNode.features?.length ? (
        <div className="mt-3 grid gap-2">
          <div className="text-xs font-semibold text-muted-foreground">Features</div>
          {selectedNode.features.map((feature) => (
            <JsonConfigEditor
              key={feature.type}
              label={feature.type}
              onApply={(config) =>
                onUpdateFeatureConfig(selectedNode.id, feature.type, config)}
              value={feature.config}
            />
          ))}
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => onCopyNode(selectedNode.id)} size="sm" variant="secondary">
          复制
        </Button>
        <Button onClick={() => onMoveNode(selectedNode.id, 'up')} size="sm" variant="secondary">
          上移
        </Button>
        <Button onClick={() => onMoveNode(selectedNode.id, 'down')} size="sm" variant="secondary">
          下移
        </Button>
        <Button onClick={() => onInsertTextNode(selectedNode.id)} size="sm" variant="secondary">
          插入文本
        </Button>
        <Button onClick={() => onDeleteNode(selectedNode.id)} size="sm" variant="destructive">
          删除
        </Button>
      </div>
    </section>
  )
}

function PropEditor({
  name,
  value,
  onChange,
}: {
  name: string
  value: unknown
  onChange(value: unknown): void
}) {
  if (typeof value === 'boolean') {
    return (
      <label className="flex items-center justify-between gap-3 text-xs">
        <span className="text-muted-foreground">{name}</span>
        <Checkbox checked={value} onCheckedChange={(checked) => onChange(Boolean(checked))} />
      </label>
    )
  }
  if (typeof value === 'number') {
    return (
      <label className="grid gap-1 text-xs">
        <span className="text-muted-foreground">{name}</span>
        <Input
          className="h-8"
          onBlur={(event) => onChange(Number(event.target.value))}
          type="number"
          defaultValue={value}
        />
      </label>
    )
  }
  if (typeof value === 'string') {
    return (
      <label className="grid gap-1 text-xs">
        <span className="text-muted-foreground">{name}</span>
        <Input
          className="h-8"
          onBlur={(event) => onChange(event.target.value)}
          defaultValue={value}
        />
      </label>
    )
  }
  return (
    <JsonConfigEditor
      label={name}
      onApply={(nextValue) => onChange(nextValue)}
      value={value}
    />
  )
}

function JsonConfigEditor({
  label,
  value,
  onApply,
}: {
  label: string
  value: unknown
  onApply(value: Record<string, unknown>): void
}) {
  const [raw, setRaw] = useState(() => JSON.stringify(value, null, 2))
  const [error, setError] = useState<string | null>(null)

  function apply() {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>
      setError(null)
      onApply(parsed)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'JSON 解析失败')
    }
  }

  return (
    <div className="grid gap-1 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground">{label}</span>
        <Button onClick={apply} size="xs" variant="secondary">应用</Button>
      </div>
      <div className="overflow-hidden rounded-md border border-border">
        <MonacoEditor
          height="140px"
          language="json"
          onChange={(nextValue) => setRaw(nextValue ?? '')}
          options={{
            automaticLayout: true,
            folding: true,
            fontLigatures: true,
            fontSize: 12,
            lineNumbers: 'off',
            minimap: { enabled: false },
            padding: { top: 8, bottom: 8 },
            scrollBeyondLastLine: false,
            stickyScroll: { enabled: false },
            wordWrap: 'on',
          }}
          theme="vs-light"
          value={raw}
        />
      </div>
      {error ? <span className="text-destructive">{error}</span> : null}
    </div>
  )
}

function TimelinePanel({
  transactions,
  checkpoints,
  onCreateCheckpoint,
}: {
  transactions: TransactionLogEntry[]
  checkpoints: CheckpointEntry[]
  onCreateCheckpoint(): void
}) {
  return (
    <section className="rounded-lg border border-border p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold">Transaction Timeline</h3>
        <Button onClick={onCreateCheckpoint} size="xs" variant="secondary">Checkpoint</Button>
      </div>
      <div className="grid gap-2">
        {transactions.slice(-5).reverse().map((entry) => (
          <div className="rounded-md bg-muted/50 p-2 text-xs" key={entry.id}>
            <div className="font-medium">{entry.reason}</div>
            <div className="text-muted-foreground">
              r{entry.revision} · {entry.source} · {entry.changedNodeIds.join(', ') || 'no node changes'}
            </div>
            <div className="mt-1 text-muted-foreground">
              {entry.operations.map((operation) => operation.op).join(' / ')}
            </div>
          </div>
        ))}
        {transactions.length === 0 ? (
          <p className="m-0 text-xs text-muted-foreground">暂无 transaction</p>
        ) : null}
      </div>
      {checkpoints.length ? (
        <div className="mt-3 grid gap-1 text-xs text-muted-foreground">
          <div className="font-semibold text-foreground">Checkpoints</div>
          {checkpoints.slice(-3).reverse().map((checkpoint) => (
            <div key={checkpoint.id}>{checkpoint.title} · r{checkpoint.revision}</div>
          ))}
        </div>
      ) : null}
    </section>
  )
}

function ObservabilityPanel({
  agentContext,
  document,
  selection,
  selectedNode,
  transactions,
  diagnostics,
}: {
  agentContext: AgentContext
  document: PageDocument
  selection: EditorSelectionState
  selectedNode: ASTNode | undefined
  transactions: TransactionLogEntry[]
  diagnostics: Diagnostic[]
}) {
  const latest = transactions.at(-1)
  return (
    <section className="rounded-lg border border-border p-3">
      <h3 className="m-0 text-sm font-semibold">Agent / Tool Observability</h3>
      <div className="mt-2 grid gap-1 text-xs text-muted-foreground">
        <div>
          AgentContext：{agentContext.version} · {agentContext.generatedAt}
        </div>
        <div>Context Projection：document {document.documentId} · revision {document.revision}</div>
        <div>
          SelectionContext：{agentContext.selection?.selectedNodeId ?? selection.selectedNodeId ?? 'none'} · {agentContext.selection?.selectedNode?.type ?? selectedNode?.type ?? 'none'}
        </div>
        <div>
          Selection scope：children {agentContext.selection?.childNodeIds.length ?? 0} · siblings {agentContext.selection?.siblingNodeIds.length ?? 0}
        </div>
        <div>
          Available tools：{agentContext.availableTools.length}
        </div>
        <div>
          Context budget：nodes {agentContext.document.nodes.length}/{agentContext.budget.maxNodes} · tools {agentContext.availableTools.length}/{agentContext.budget.maxTools}
        </div>
        <div>
          CapabilityContext：{agentContext.capability.capabilities.length} capabilities · {agentContext.capability.scope}
        </div>
        <div>
          DataContext：{agentContext.data.dataSources.length} sources · {agentContext.data.queries.length} queries · {agentContext.data.fields.length} fields
        </div>
        <div>
          ErrorContext：{agentContext.errors.errorCount} errors · {agentContext.errors.warningCount} warnings
        </div>
        <div>
          RecentChangeContext：{agentContext.recentChanges.transactions.length} transactions · changed {agentContext.recentChanges.changedNodeIds.length} nodes
        </div>
        <div>
          Plan/Execute/Verify：{agentContext.plan.stages.map((stage) => `${stage.name}:${stage.status}`).join(' / ')}
        </div>
        <div>
          Diff Preview：{agentContext.diffPreview.pendingChanges.length} pending summaries · confirmation {agentContext.diffPreview.requiresConfirmation ? 'required' : 'not required'}
        </div>
        <div>Tool / Transaction：{latest ? latest.reason : '暂无执行记录'}</div>
        <div>Capability：visual.edit allowed · Policy：local playground</div>
        <div>Diagnostics：{agentContext.diagnostics.length || diagnostics.length || 'none'}</div>
      </div>
      <div className="mt-2 rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">
        Conversation：{agentContext.conversation.persisted ? 'persisted summary' : 'ephemeral summary'} · messages {agentContext.conversation.messageCount}
      </div>
      {diagnostics.length ? (
        <div className="mt-2 grid gap-1">
          {diagnostics.slice(0, 3).map((diagnostic, index) => (
            <div className="rounded-md bg-destructive/10 p-2 text-xs text-destructive" key={`${diagnostic.code}-${index}`}>
              {diagnostic.code}: {diagnostic.message}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  )
}
