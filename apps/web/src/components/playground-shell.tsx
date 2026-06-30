'use client'

import {
  DocumentHistory,
  cloneNode,
  findNode,
  validateDocument,
} from '@pooka/document-core'
import { resolveAgentContext, type RecentChangeInput } from '@pooka/agent-core'
import {
  pageDocumentSchema,
  type ASTNode,
  type PageDocument,
  type PatchOperation,
  type TransactionResult,
} from '@pooka/protocol'
import { createBuiltinToolRegistry } from '@pooka/tool-core'
import { Button } from '@pooka/ui/components/button'
import { Drawer, DrawerContent } from '@pooka/ui/components/drawer'
import { Input } from '@pooka/ui/components/input'
import { NativeSelect, NativeSelectOption } from '@pooka/ui/components/native-select'
import {
  Download,
  GripVertical,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react'
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
} from 'react-resizable-panels'
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { ChatPanel } from './chat-panel'
import {
  DocumentInspector,
  type CheckpointEntry,
  type TransactionLogEntry,
} from './document-inspector'
import { usePlaygroundEditorState } from './playground-editor-state'
import { PreviewFrame } from './preview-frame'

interface PlaygroundShellProps {
  initialDocument: PageDocument
  templateSwitcher?: {
    current: 'crud' | 'create' | 'detail' | 'edit'
    items: Array<{
      key: 'crud' | 'create' | 'detail' | 'edit'
      label: string
      href: string
    }>
  }
}

export function PlaygroundShell({ initialDocument, templateSwitcher }: PlaygroundShellProps) {
  const [document, setDocument] = useState(initialDocument)
  const [sequence, setSequence] = useState(1)
  const [changedNodeIds, setChangedNodeIds] = useState<string[]>([])
  const [transactions, setTransactions] = useState<TransactionLogEntry[]>([])
  const [checkpoints, setCheckpoints] = useState<CheckpointEntry[]>([])
  const [revealRequest, setRevealRequest] = useState<{
    nodeId: string
    nonce: number
  } | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const importRef = useRef<HTMLInputElement>(null)
  const historyRef = useRef<DocumentHistory | undefined>(undefined)
  historyRef.current ??= new DocumentHistory(initialDocument)
  const history = historyRef.current
  const editor = usePlaygroundEditorState()
  const [isDesktop, setIsDesktop] = useState(false)
  const [leftPanelOpen, setLeftPanelOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false)
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false)
  const lastLayoutRef = useRef<'desktop' | 'mobile' | null>(null)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    const updateLayout = (matches: boolean) => {
      setIsDesktop(matches)
      const nextLayout: 'desktop' | 'mobile' = matches ? 'desktop' : 'mobile'
      if (nextLayout === lastLayoutRef.current) return
      if (nextLayout === 'desktop') {
        setLeftPanelOpen(true)
        setRightPanelOpen(true)
      } else {
        setLeftPanelOpen(false)
        setRightPanelOpen(false)
        setLeftDrawerOpen(false)
        setRightDrawerOpen(false)
      }
      lastLayoutRef.current = nextLayout
    }

    updateLayout(mediaQuery.matches)
    const listener = (event: MediaQueryListEvent) => updateLayout(event.matches)
    mediaQuery.addEventListener('change', listener)
    return () => mediaQuery.removeEventListener('change', listener)
  }, [])

  const table = useMemo(
    () => findNode(document.root, 'table_users')?.node,
    [document],
  )
  const selectedLocation = useMemo(
    () =>
      editor.state.selection.selectedNodeId
        ? findNode(document.root, editor.state.selection.selectedNodeId)
        : undefined,
    [document, editor.state.selection.selectedNodeId],
  )
  const diagnostics = useMemo(() => validateDocument(document), [document])
  const tools = useMemo(() => createBuiltinToolRegistry().list(), [])
  const recentChanges = useMemo<RecentChangeInput[]>(
    () =>
      transactions.map((transaction) => ({
        id: transaction.id,
        reason: transaction.reason,
        source: transaction.source,
        revision: transaction.revision,
        changedNodeIds: transaction.changedNodeIds,
        operations: transaction.operations,
      })),
    [transactions],
  )
  const agentSelection = useMemo(
    () => ({
      selectedNodeId: editor.state.selection.selectedNodeId,
      hoveredNodeId: editor.state.selection.hoveredNodeId,
      focusedPanel: editor.state.selection.focusedPanel,
      selectionSource: editor.state.selection.selectionSource,
    }),
    [
      editor.state.selection.focusedPanel,
      editor.state.selection.hoveredNodeId,
      editor.state.selection.selectedNodeId,
      editor.state.selection.selectionSource,
    ],
  )
  const agentContext = useMemo(
    () =>
      resolveAgentContext({
        document,
        tools,
        selection: agentSelection,
        diagnostics,
        recentChanges,
        messageCount: 0,
      }),
    [agentSelection, diagnostics, document, recentChanges, tools],
  )

  function commitOperations(
    reason: string,
    operations: PatchOperation[],
    options: { keepSelection?: boolean } = {},
  ): TransactionResult {
    const result = history.commit({
      id: `tx_${crypto.randomUUID()}`,
      baseRevision: document.revision,
      operations,
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
        reason,
      },
    })

    if (result.ok) {
      setDocument(history.document)
      setChangedNodeIds(result.changedNodeIds)
      setTransactions((current) => [
        ...current,
        {
          id: result.transactionId,
          reason,
          source: 'user',
          createdAt: new Date().toISOString(),
          revision: result.revision,
          changedNodeIds: result.changedNodeIds,
          operations,
        },
      ])
      setSaveState('idle')
      if (!options.keepSelection) editor.actions.resetSelection()
    }
    return result
  }

  function handleAddColumn() {
    const next = sequence + 1
    const result = commitOperations(
      'Add table column',
      [{
        op: 'node.add',
        parentId: 'table_users',
        node: {
          id: `column_custom_${next}`,
          type: 'table-column',
          version: 1,
          props: {
            field: `custom${next}`,
            title: `Custom column ${next}`,
            valueType: 'text',
          },
        },
      }],
    )

    if (result.ok) {
      setSequence(next)
    }
  }

  function handleRemoveLastColumn() {
    const lastColumn = table?.children?.at(-1)
    if (!lastColumn || (table?.children?.length ?? 0) <= 1) return

    commitOperations(
      'Remove table column',
      [{
        op: 'node.remove',
        nodeId: lastColumn.id,
      }],
    )
  }

  function handleUndo() {
    const result = history.undo()
    if (result?.ok) {
      setDocument(history.document)
      setChangedNodeIds(result.changedNodeIds)
      logHistoryResult('Undo', result)
      setSaveState('idle')
      editor.actions.resetSelection()
    }
  }

  function handleRedo() {
    const result = history.redo()
    if (result?.ok) {
      setDocument(history.document)
      setChangedNodeIds(result.changedNodeIds)
      logHistoryResult('Redo', result)
      setSaveState('idle')
      editor.actions.resetSelection()
    }
  }

  function logHistoryResult(reason: string, result: Extract<TransactionResult, { ok: true }>) {
    setTransactions((current) => [
      ...current,
      {
        id: result.transactionId,
        reason,
        source: 'user',
        createdAt: new Date().toISOString(),
        revision: result.revision,
        changedNodeIds: result.changedNodeIds,
        operations: result.inverseTransaction.operations,
      },
    ])
  }

  async function handleSave() {
    setSaveState('saving')
    const response = await fetch(`/api/documents/${document.documentId}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(document),
    })
    setSaveState(response.ok ? 'saved' : 'error')
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(document, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = window.document.createElement('a')
    anchor.href = url
    anchor.download = `${document.documentId}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport(file: File) {
    let value: unknown
    try {
      value = JSON.parse(await file.text()) as unknown
    } catch {
      setSaveState('error')
      return
    }
    const parsed = pageDocumentSchema.safeParse(value)
    if (!parsed.success) {
      setSaveState('error')
      return
    }
    const importedDocument = parsed.data as PageDocument
    historyRef.current = new DocumentHistory(importedDocument)
    setDocument(importedDocument)
    setChangedNodeIds(collectNodeIds(importedDocument.root))
    setSaveState('idle')
    editor.actions.resetSelection()
  }

  function handleUpdateNodeProps(nodeId: string, changes: Record<string, unknown>) {
    commitOperations(
      'Update node props',
      [{
        op: 'node.props.update',
        nodeId,
        changes,
      }],
      { keepSelection: true },
    )
  }

  function handleUpdateFeatureConfig(
    nodeId: string,
    featureType: string,
    config: Record<string, unknown>,
  ) {
    commitOperations(
      'Update feature config',
      [{
        op: 'feature.update',
        nodeId,
        featureType,
        config,
        replace: true,
      }],
      { keepSelection: true },
    )
  }

  function handleCopyNode(nodeId: string) {
    const location = findNode(document.root, nodeId)
    if (!location?.parent) return
    const copied = cloneNodeWithNewIds(location.node)
    commitOperations(
      'Copy node',
      [{
        op: 'node.add',
        parentId: location.parent.id,
        index: location.index + 1,
        node: copied,
      }],
    )
    editor.actions.selectNode(copied.id, 'properties')
  }

  function handleDeleteNode(nodeId: string) {
    if (nodeId === document.root.id) return
    commitOperations(
      'Delete node',
      [{
        op: 'node.remove',
        nodeId,
      }],
    )
  }

  function handleMoveNode(nodeId: string, direction: 'up' | 'down') {
    const location = findNode(document.root, nodeId)
    if (!location?.parent) return
    const siblingCount = location.parent.children?.length ?? 0
    const nextIndex = direction === 'up' ? location.index - 1 : location.index + 1
    if (nextIndex < 0 || nextIndex >= siblingCount) return
    commitOperations(
      'Move node',
      [{
        op: 'node.move',
        nodeId,
        parentId: location.parent.id,
        index: nextIndex,
      }],
      { keepSelection: true },
    )
  }

  function handleInsertTextNode(parentId: string) {
    const node: ASTNode = {
      id: `text_${crypto.randomUUID().slice(0, 8)}`,
      type: 'text',
      version: 1,
      props: {
        text: '新文本',
        tone: 'default',
      },
    }
    commitOperations(
      'Insert text node',
      [{
        op: 'node.add',
        parentId,
        node,
      }],
    )
    editor.actions.selectNode(node.id, 'properties')
  }

  function handleCreateCheckpoint() {
    setCheckpoints((current) => [
      ...current,
      {
        id: `checkpoint_${crypto.randomUUID()}`,
        title: `Checkpoint ${current.length + 1}`,
        revision: document.revision,
        createdAt: new Date().toISOString(),
      },
    ])
  }

  function toggleLeftPanel() {
    if (isDesktop) {
      setLeftPanelOpen((current) => !current)
      return
    }
    setLeftDrawerOpen(true)
  }

  function toggleRightPanel() {
    if (isDesktop) {
      setRightPanelOpen((current) => !current)
      return
    }
    setRightDrawerOpen(true)
  }

  function renderChatPanel() {
    return (
      <div
        className="h-full"
        onFocus={() => editor.actions.focusPanel('chat')}
        onMouseEnter={() => editor.actions.focusPanel('chat')}
      >
        <ChatPanel
          diagnostics={diagnostics}
          document={document}
          onDocumentChange={(nextDocument) => {
            setChangedNodeIds(diffDocumentNodes(document, nextDocument))
            historyRef.current = new DocumentHistory(nextDocument)
            setDocument(nextDocument)
            setSaveState('idle')
            editor.actions.resetSelection()
          }}
          recentChanges={recentChanges}
          selection={agentSelection}
        />
      </div>
    )
  }

  function renderInspectorPanel() {
    return (
      <div
        className="h-full"
        onFocus={() => editor.actions.focusPanel('inspector')}
        onMouseEnter={() => editor.actions.focusPanel('inspector')}
      >
        <DocumentInspector
          changedNodeIds={changedNodeIds}
          checkpoints={checkpoints}
          diagnostics={diagnostics}
          document={document}
          agentContext={agentContext}
          onCopyNode={handleCopyNode}
          onCreateCheckpoint={handleCreateCheckpoint}
          onDeleteNode={handleDeleteNode}
          onHoverNode={editor.actions.hoverNode}
          onInsertTextNode={handleInsertTextNode}
          onMoveNode={handleMoveNode}
          onSelectNode={(nodeId) => {
            editor.actions.focusPanel('ast-tree')
            editor.actions.selectNode(nodeId, 'ast-tree')
            setRevealRequest((current) => ({
              nodeId,
              nonce: (current?.nonce ?? 0) + 1,
            }))
          }}
          onUpdateFeatureConfig={handleUpdateFeatureConfig}
          onUpdateNodeProps={handleUpdateNodeProps}
          selectedNode={selectedLocation?.node}
          selection={editor.state.selection}
          transactions={transactions}
          viewport={editor.state.viewport}
        />
      </div>
    )
  }

  function renderPreviewPanel() {
    return (
      <PreviewPanel
        document={document}
        editor={editor}
        historyCanRedo={history.canRedo}
        historyCanUndo={history.canUndo}
        importRef={importRef}
        isDesktop={isDesktop}
        leftPanelOpen={leftPanelOpen}
        onAddColumn={handleAddColumn}
        onExport={handleExport}
        onImport={handleImport}
        onRedo={handleRedo}
        onRemoveLastColumn={handleRemoveLastColumn}
        onSave={handleSave}
        onToggleLeftPanel={toggleLeftPanel}
        onToggleRightPanel={toggleRightPanel}
        onUndo={handleUndo}
        revealRequest={revealRequest}
        rightPanelOpen={rightPanelOpen}
        saveState={saveState}
        tableColumnCount={table?.children?.length ?? 0}
        templateSwitcher={templateSwitcher}
      />
    )
  }

  return (
    <main className="h-full min-h-0 overflow-hidden px-0 pb-0">
      <div className="flex h-full min-h-0 w-full flex-col">


        {isDesktop && leftPanelOpen && rightPanelOpen ? (
          <PanelGroup className="min-h-0 flex-1" direction="horizontal">
            <Panel defaultSize={20} minSize={16}>
              {renderChatPanel()}
            </Panel>
            <ResizeHandle />
            <Panel defaultSize={60} minSize={40}>
              {renderPreviewPanel()}
            </Panel>
            <ResizeHandle />
            <Panel defaultSize={20} minSize={16}>
              {renderInspectorPanel()}
            </Panel>
          </PanelGroup>
        ) : isDesktop && leftPanelOpen ? (
          <PanelGroup className="min-h-0 flex-1" direction="horizontal">
            <Panel defaultSize={24} minSize={16}>
              {renderChatPanel()}
            </Panel>
            <ResizeHandle />
            <Panel defaultSize={76} minSize={55}>
              {renderPreviewPanel()}
            </Panel>
          </PanelGroup>
        ) : isDesktop && rightPanelOpen ? (
          <PanelGroup className="min-h-0 flex-1" direction="horizontal">
            <Panel defaultSize={76} minSize={55}>
              {renderPreviewPanel()}
            </Panel>
            <ResizeHandle />
            <Panel defaultSize={24} minSize={16}>
              {renderInspectorPanel()}
            </Panel>
          </PanelGroup>
        ) : (
          <div className="min-h-0 flex-1">
            {renderPreviewPanel()}
          </div>
        )}

        <Drawer onOpenChange={setLeftDrawerOpen} open={!isDesktop && leftDrawerOpen}>
          <DrawerContent className="w-[min(92vw,520px)] p-3" side="left">
            <div className="h-full min-h-0">{renderChatPanel()}</div>
          </DrawerContent>
        </Drawer>
        <Drawer onOpenChange={setRightDrawerOpen} open={!isDesktop && rightDrawerOpen}>
          <DrawerContent className="w-[min(92vw,560px)] p-3" side="right">
            <div className="h-full min-h-0">{renderInspectorPanel()}</div>
          </DrawerContent>
        </Drawer>
      </div>
    </main>
  )
}

interface PreviewPanelProps {
  document: PageDocument
  editor: ReturnType<typeof usePlaygroundEditorState>
  historyCanRedo: boolean
  historyCanUndo: boolean
  importRef: RefObject<HTMLInputElement | null>
  isDesktop: boolean
  leftPanelOpen: boolean
  onAddColumn(): void
  onExport(): void
  onImport(file: File): Promise<void>
  onRedo(): void
  onRemoveLastColumn(): void
  onSave(): void
  onToggleLeftPanel(): void
  onToggleRightPanel(): void
  onUndo(): void
  revealRequest: { nodeId: string; nonce: number } | null
  rightPanelOpen: boolean
  saveState: 'idle' | 'saving' | 'saved' | 'error'
  tableColumnCount: number
  templateSwitcher?: PlaygroundShellProps['templateSwitcher']
}

function PreviewPanel({
  document,
  editor,
  historyCanRedo,
  historyCanUndo,
  importRef,
  isDesktop,
  leftPanelOpen,
  onAddColumn,
  onExport,
  onImport,
  onRedo,
  onRemoveLastColumn,
  onSave,
  onToggleLeftPanel,
  onToggleRightPanel,
  onUndo,
  revealRequest,
  rightPanelOpen,
  saveState,
  tableColumnCount,
  templateSwitcher,
}: PreviewPanelProps) {
  const leftToggleLabel = isDesktop && leftPanelOpen ? 'Hide Pooka Chat' : 'Show Pooka Chat'
  const rightToggleLabel =
    isDesktop && rightPanelOpen ? 'Hide Document Inspector' : 'Show Document Inspector'
  const saveLabel =
    saveState === 'saving'
      ? 'Saving'
      : saveState === 'saved'
        ? 'Saved'
        : saveState === 'error'
          ? 'Save failed'
          : 'Save'

  return (
    <section
      className="panel-surface flex h-full min-w-0 flex-col overflow-hidden"
      onFocus={() => editor.actions.focusPanel('preview')}
      onMouseEnter={() => editor.actions.focusPanel('preview')}
    >
      <div className="shrink-0 border-b border-border bg-background/95 px-3 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-md border border-border bg-muted/30 p-1">
            <Button
              aria-label={leftToggleLabel}
              onClick={onToggleLeftPanel}
              size="icon-sm"
              title={leftToggleLabel}
              variant={leftPanelOpen ? 'secondary' : 'ghost'}
            >
              {isDesktop && leftPanelOpen ? (
                <PanelLeftClose size={16} />
              ) : (
                <PanelLeftOpen size={16} />
              )}
            </Button>
            <Button
              aria-label={rightToggleLabel}
              onClick={onToggleRightPanel}
              size="icon-sm"
              title={rightToggleLabel}
              variant={rightPanelOpen ? 'secondary' : 'ghost'}
            >
              {isDesktop && rightPanelOpen ? (
                <PanelRightClose size={16} />
              ) : (
                <PanelRightOpen size={16} />
              )}
            </Button>
          </div>

          {templateSwitcher ? (
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              Template
              <NativeSelect
                aria-label="Template type"
                className="min-w-28 bg-background"
                onChange={(event) => {
                  const next = templateSwitcher.items.find(
                    (item) => item.key === event.currentTarget.value,
                  )
                  if (next && next.key !== templateSwitcher.current) {
                    window.location.assign(next.href)
                  }
                }}
                size="sm"
                value={templateSwitcher.current}
              >
                {templateSwitcher.items.map((item) => (
                  <NativeSelectOption key={item.key} value={item.key}>
                    {item.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
          ) : null}

          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            Device
            <NativeSelect
              aria-label="Device type"
              className="min-w-28 bg-background"
              onChange={(event) =>
                editor.actions.updateViewport({
                  device: event.currentTarget.value as 'desktop' | 'tablet' | 'mobile',
                })
              }
              size="sm"
              value={editor.state.viewport.device}
            >
              <NativeSelectOption value="desktop">desktop</NativeSelectOption>
              <NativeSelectOption value="tablet">tablet</NativeSelectOption>
              <NativeSelectOption value="mobile">mobile</NativeSelectOption>
            </NativeSelect>
          </label>

          <div className="h-6 w-px bg-border" />

          <div className="flex flex-wrap items-center gap-1">
            <Button
              disabled={!historyCanUndo}
              onClick={onUndo}
              size="sm"
              variant="secondary"
            >
              <Undo2 size={16} />
              Undo
            </Button>
            <Button
              disabled={!historyCanRedo}
              onClick={onRedo}
              size="sm"
              variant="secondary"
            >
              <Redo2 size={16} />
              Redo
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <Button onClick={onAddColumn} size="sm">
              <Plus size={16} />
              Add column
            </Button>
            <Button
              disabled={tableColumnCount <= 1}
              onClick={onRemoveLastColumn}
              size="sm"
              variant="secondary"
            >
              <Trash2 size={16} />
              Remove last
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <Button
              aria-label={saveLabel}
              disabled={saveState === 'saving'}
              onClick={onSave}
              size="icon-sm"
              title={saveLabel}
              variant="secondary"
            >
              <Save size={16} />
            </Button>
            <Button
              aria-label="Import"
              onClick={() => importRef.current?.click()}
              size="icon-sm"
              title="Import"
              variant="secondary"
            >
              <Upload size={16} />
            </Button>
            <Input
              accept="application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void onImport(file)
                event.target.value = ''
              }}
              ref={importRef}
              type="file"
            />
            <Button
              aria-label="Export"
              onClick={onExport}
              size="icon-sm"
              title="Export"
              variant="secondary"
            >
              <Download size={16} />
            </Button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <PreviewFrame
          document={document}
          onHoverNode={editor.actions.hoverNode}
          onHoverOverlayChange={editor.actions.setHoverOverlay}
          onSelectNode={(nodeId) => {
            editor.actions.focusPanel('preview')
            editor.actions.selectNode(nodeId, 'preview')
          }}
          onSelectedOverlayChange={editor.actions.setSelectedOverlay}
          revealRequest={revealRequest}
          selection={editor.state.selection}
          viewport={editor.state.viewport}
        />
      </div>
    </section>
  )
}

function cloneNodeWithNewIds(node: ASTNode): ASTNode {
  const cloned = cloneNode(node)
  function rewrite(current: ASTNode) {
    current.id = `${current.id}_copy_${crypto.randomUUID().slice(0, 6)}`
    current.children?.forEach(rewrite)
  }
  rewrite(cloned)
  return cloned
}

function ResizeHandle() {
  return (
    <PanelResizeHandle className="group mx-1 flex w-2 items-center justify-center rounded-full outline-none">
      <GripVertical
        className="text-muted-foreground group-data-[resize-handle-active]:text-primary"
        size={16}
      />
    </PanelResizeHandle>
  )
}

function collectNodeIds(node: PageDocument['root']): string[] {
  return [node.id, ...(node.children ?? []).flatMap(collectNodeIds)]
}

function diffDocumentNodes(
  previous: PageDocument,
  next: PageDocument,
): string[] {
  const before = new Map<string, string>()
  const after = new Map<string, string>()
  function visit(
    node: PageDocument['root'],
    target: Map<string, string>,
  ) {
    target.set(node.id, JSON.stringify(node))
    for (const child of node.children ?? []) visit(child, target)
  }
  visit(previous.root, before)
  visit(next.root, after)
  return [...new Set([...before.keys(), ...after.keys()])].filter(
    (id) => before.get(id) !== after.get(id),
  )
}
