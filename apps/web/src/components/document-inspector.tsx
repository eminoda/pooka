'use client'

import type { PageDocument } from '@pooka/protocol'
import dynamic from 'next/dynamic'
import { useMemo } from 'react'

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
}

export function DocumentInspector({
  document,
  changedNodeIds,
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
      </div>
      <div className="min-h-0 flex-1">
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
    </aside>
  )
}
