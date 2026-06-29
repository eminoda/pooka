'use client'

import type { ASTNode, PageDocument } from '@pooka/protocol'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { EditorSelectionState } from './playground-editor-state'

interface DocumentOutlineProps {
  document: PageDocument
  changedNodeIds: string[]
  selection: EditorSelectionState
  onSelectNode(nodeId: string): void
  onHoverNode(nodeId: string | null): void
}

export function DocumentOutline({
  document,
  changedNodeIds,
  selection,
  onSelectNode,
  onHoverNode,
}: DocumentOutlineProps) {
  const changedNodeSet = useMemo(
    () => new Set(changedNodeIds),
    [changedNodeIds],
  )
  const [expandedNodeIds, setExpandedNodeIds] = useState<Set<string>>(
    () => new Set([document.root.id]),
  )

  useEffect(() => {
    setExpandedNodeIds((current) => new Set([...current, document.root.id]))
  }, [document.root.id])

  function toggleNode(nodeId: string) {
    setExpandedNodeIds((current) => {
      const next = new Set(current)
      if (next.has(nodeId)) next.delete(nodeId)
      else next.add(nodeId)
      return next
    })
  }

  return (
    <section className="flex min-h-0 flex-col border-b border-border">
      <div className="flex items-center justify-between px-4 py-2">
        <div>
          <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Document Outline
          </h3>
          <p className="m-0 mt-0.5 text-xs text-muted-foreground">
            AST Tree · 展开/收缩 · 选择节点
          </p>
        </div>
      </div>
      <div className="max-h-72 overflow-auto px-2 pb-2">
        <OutlineNode
          changedNodeSet={changedNodeSet}
          depth={0}
          expandedNodeIds={expandedNodeIds}
          node={document.root}
          onHoverNode={onHoverNode}
          onSelectNode={onSelectNode}
          onToggleNode={toggleNode}
          selection={selection}
        />
      </div>
    </section>
  )
}

interface OutlineNodeProps {
  node: ASTNode
  depth: number
  expandedNodeIds: Set<string>
  changedNodeSet: Set<string>
  selection: EditorSelectionState
  onSelectNode(nodeId: string): void
  onHoverNode(nodeId: string | null): void
  onToggleNode(nodeId: string): void
}

function OutlineNode({
  node,
  depth,
  expandedNodeIds,
  changedNodeSet,
  selection,
  onSelectNode,
  onHoverNode,
  onToggleNode,
}: OutlineNodeProps) {
  const children = node.children ?? []
  const hasChildren = children.length > 0
  const expanded = expandedNodeIds.has(node.id)
  const selected = selection.selectedNodeId === node.id
  const hovered = selection.hoveredNodeId === node.id
  const changed = changedNodeSet.has(node.id)

  return (
    <div>
      <div
        className={[
          'group flex items-center gap-1 rounded-md px-2 py-1 text-xs',
          selected ? 'bg-primary text-primary-foreground' : '',
          !selected && hovered ? 'bg-muted text-foreground' : '',
          !selected && !hovered ? 'text-foreground hover:bg-muted' : '',
        ].join(' ')}
        onMouseEnter={() => onHoverNode(node.id)}
        onMouseLeave={() => onHoverNode(null)}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <button
          aria-label={expanded ? '收缩节点' : '展开节点'}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-background/80"
          disabled={!hasChildren}
          onClick={(event) => {
            event.stopPropagation()
            onToggleNode(node.id)
          }}
          type="button"
        >
          {hasChildren ? (
            expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          ) : (
            <span className="h-1 w-1 rounded-full bg-current opacity-40" />
          )}
        </button>
        <button
          className="min-w-0 flex-1 truncate text-left"
          onClick={() => onSelectNode(node.id)}
          type="button"
        >
          <span className="font-medium">{node.type}</span>
          <span className={selected ? 'text-primary-foreground/80' : 'text-muted-foreground'}>
            {' '}
            {getNodeDisplayLabel(node)}
          </span>
        </button>
        {changed ? (
          <span
            className={[
              'rounded-full px-1.5 py-0.5 text-[10px]',
              selected
                ? 'bg-primary-foreground/20 text-primary-foreground'
                : 'bg-amber-100 text-amber-700',
            ].join(' ')}
          >
            changed
          </span>
        ) : null}
      </div>
      {expanded
        ? children.map((child) => (
            <OutlineNode
              changedNodeSet={changedNodeSet}
              depth={depth + 1}
              expandedNodeIds={expandedNodeIds}
              key={child.id}
              node={child}
              onHoverNode={onHoverNode}
              onSelectNode={onSelectNode}
              onToggleNode={onToggleNode}
              selection={selection}
            />
          ))
        : null}
    </div>
  )
}

function getNodeDisplayLabel(node: ASTNode): string {
  const props = node.props as Record<string, unknown>
  const candidates = [
    props.title,
    props.label,
    props.text,
    props.name,
    props.field,
    node.id,
  ]
  const value = candidates.find((candidate) => typeof candidate === 'string')
  return typeof value === 'string' ? value : node.id
}
