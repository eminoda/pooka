'use client'

import {
  DocumentHistory,
  findNode,
} from '@pooka/document-core'
import { pageDocumentSchema, type PageDocument } from '@pooka/protocol'
import {
  Download,
  GripVertical,
  Plus,
  Redo2,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react'
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
} from 'react-resizable-panels'
import { useMemo, useRef, useState } from 'react'
import { ChatPanel } from './chat-panel'
import { PreviewFrame } from './preview-frame'

interface EditorShellProps {
  initialDocument: PageDocument
}

export function EditorShell({ initialDocument }: EditorShellProps) {
  const [document, setDocument] = useState(initialDocument)
  const [sequence, setSequence] = useState(1)
  const [changedNodeIds, setChangedNodeIds] = useState<string[]>([])
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const importRef = useRef<HTMLInputElement>(null)
  const historyRef = useRef<DocumentHistory | undefined>(undefined)
  historyRef.current ??= new DocumentHistory(initialDocument)
  const history = historyRef.current

  const table = useMemo(
    () => findNode(document.root, 'table_users')?.node,
    [document],
  )

  function handleAddColumn() {
    const next = sequence + 1
    const result = history.commit({
      id: `tx_add_column_${next}`,
      baseRevision: document.revision,
      operations: [{
        op: 'node.add',
        parentId: 'table_users',
        node: {
          id: `column_custom_${next}`,
          type: 'table-column',
          version: 1,
          props: {
            field: `custom${next}`,
            title: `自定义列 ${next}`,
            valueType: 'text',
          },
        },
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
        reason: 'Add table column',
      },
    })

    if (result.ok) {
      setDocument(history.document)
      setChangedNodeIds(result.changedNodeIds)
      setSequence(next)
      setSaveState('idle')
    }
  }

  function handleRemoveLastColumn() {
    const lastColumn = table?.children?.at(-1)
    if (!lastColumn || (table?.children?.length ?? 0) <= 1) return

    const result = history.commit({
      id: `tx_remove_${lastColumn.id}`,
      baseRevision: document.revision,
      operations: [{
        op: 'node.remove',
        nodeId: lastColumn.id,
      }],
      metadata: {
        source: 'user',
        createdAt: new Date().toISOString(),
        reason: 'Remove table column',
      },
    })

    if (result.ok) {
      setDocument(history.document)
      setChangedNodeIds(result.changedNodeIds)
      setSaveState('idle')
    }
  }

  function handleUndo() {
    const result = history.undo()
    if (result?.ok) {
      setDocument(history.document)
      setChangedNodeIds(result.changedNodeIds)
      setSaveState('idle')
    }
  }

  function handleRedo() {
    const result = history.redo()
    if (result?.ok) {
      setDocument(history.document)
      setChangedNodeIds(result.changedNodeIds)
      setSaveState('idle')
    }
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
  }

  return (
    <main className="min-h-screen p-5 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2 text-primary">
              <Sparkles size={18} />
              <span className="text-sm font-semibold">Pooka MVP</span>
            </div>
            <h1 className="m-0 text-2xl font-bold tracking-tight">
              PageDocument 事务演示
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              当前 revision：{document.revision} · TableColumn 是独立 AST 节点
            </p>
          </div>

          <div className="flex gap-2">
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium disabled:opacity-50"
              disabled={!history.canUndo}
              onClick={handleUndo}
              type="button"
            >
              <Undo2 size={16} />
              撤销
            </button>
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium disabled:opacity-50"
              disabled={!history.canRedo}
              onClick={handleRedo}
              type="button"
            >
              <Redo2 size={16} />
              重做
            </button>
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
              onClick={handleAddColumn}
              type="button"
            >
              <Plus size={16} />
              添加列
            </button>
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
              disabled={(table?.children?.length ?? 0) <= 1}
              onClick={handleRemoveLastColumn}
              type="button"
            >
              <Trash2 size={16} />
              删除末列
            </button>
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium"
              disabled={saveState === 'saving'}
              onClick={handleSave}
              type="button"
            >
              <Save size={16} />
              {saveState === 'saving'
                ? '保存中'
                : saveState === 'saved'
                  ? '已保存'
                  : saveState === 'error'
                    ? '保存失败'
                    : '保存'}
            </button>
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium"
              onClick={() => importRef.current?.click()}
              type="button"
            >
              <Upload size={16} />
              导入
            </button>
            <input
              accept="application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void handleImport(file)
                event.target.value = ''
              }}
              ref={importRef}
              type="file"
            />
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium"
              onClick={handleExport}
              type="button"
            >
              <Download size={16} />
              导出
            </button>
          </div>
        </header>

        <PanelGroup className="min-h-[700px]" direction="horizontal">
          <Panel defaultSize={25} minSize={18}>
            <ChatPanel
              document={document}
              onDocumentChange={(nextDocument) => {
                setChangedNodeIds(diffDocumentNodes(document, nextDocument))
                historyRef.current = new DocumentHistory(nextDocument)
                setDocument(nextDocument)
                setSaveState('idle')
              }}
            />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={50} minSize={30}>
            <section className="panel-surface h-full min-w-0 overflow-hidden">
              <PreviewFrame document={document} />
            </section>
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={18}>
            <aside className="panel-surface h-full overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <h2 className="m-0 text-sm font-semibold">
                  Document Inspector
                </h2>
                <p className="m-0 mt-1 text-xs text-muted-foreground">
                  Transaction Diff：{changedNodeIds.length
                    ? changedNodeIds.join(', ')
                    : '暂无变更'}
                </p>
              </div>
              <pre className="m-0 max-h-[650px] overflow-auto p-4 text-xs leading-relaxed">
                {JSON.stringify(document, null, 2)}
              </pre>
            </aside>
          </Panel>
        </PanelGroup>
      </div>
    </main>
  )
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
