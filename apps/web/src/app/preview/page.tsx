'use client'

import { createCrudDocument } from '@pooka/document-core'
import type {
  EditorPreviewMessage,
  PageDocument,
  PreviewNodeRect,
} from '@pooka/protocol'
import { PageRenderer } from '@pooka/renderer-react'
import { useEffect, useRef, useState } from 'react'

export default function PreviewPage() {
  const [document, setDocument] = useState<PageDocument>(createCrudDocument())
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const selectedNodeIdRef = useRef<string | null>(null)

  useEffect(() => {
    function receive(event: MessageEvent<EditorPreviewMessage>) {
      if (event.origin !== window.location.origin) return
      if (event.data.type === 'pooka.preview.document') {
        setDocument(event.data.document)
      }
      if (event.data.type === 'pooka.preview.selection') {
        const nextSelectedNodeId = event.data.selectedNodeId
        selectedNodeIdRef.current = nextSelectedNodeId
        setSelectedNodeId(nextSelectedNodeId)
        setHoveredNodeId(event.data.hoveredNodeId)
      }
      if (event.data.type === 'pooka.preview.revealNode') {
        selectedNodeIdRef.current = event.data.nodeId
        setSelectedNodeId(event.data.nodeId)
        const element = getNodeElement(event.data.nodeId)
        element?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
        postNodeRect(event.data.nodeId)
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])

  useEffect(() => {
    function handleMouseMove(event: MouseEvent) {
      const nodeId = getEventNodeId(event)
      if (nodeId === hoveredNodeId) return
      setHoveredNodeId(nodeId)
      postMessageToEditor({
        type: 'pooka.preview.nodeHover',
        nodeId,
        ...(nodeId ? { rect: getNodeRect(nodeId) ?? undefined } : {}),
      })
    }

    function handleClick(event: MouseEvent) {
      const nodeId = getEventNodeId(event)
      if (!nodeId) return
      event.preventDefault()
      event.stopPropagation()
      selectedNodeIdRef.current = nodeId
      setSelectedNodeId(nodeId)
      postMessageToEditor({
        type: 'pooka.preview.nodeSelect',
        nodeId,
        ...(getNodeRect(nodeId) ? { rect: getNodeRect(nodeId) ?? undefined } : {}),
      })
    }

    window.document.addEventListener('mousemove', handleMouseMove, true)
    window.document.addEventListener('click', handleClick, true)
    return () => {
      window.document.removeEventListener('mousemove', handleMouseMove, true)
      window.document.removeEventListener('click', handleClick, true)
    }
  }, [hoveredNodeId])

  useEffect(() => {
    if (!selectedNodeId && !hoveredNodeId) return
    const intervalId = window.setInterval(() => {
      if (selectedNodeId) postNodeRect(selectedNodeId)
      if (hoveredNodeId && hoveredNodeId !== selectedNodeId) postNodeRect(hoveredNodeId)
    }, 250)
    return () => window.clearInterval(intervalId)
  }, [hoveredNodeId, selectedNodeId])

  return (
    <main
      className="min-h-screen bg-background p-5"
      data-pooka-hovered-node-id={hoveredNodeId ?? undefined}
      data-pooka-selected-node-id={selectedNodeId ?? undefined}
    >
      <PageRenderer document={document} />
    </main>
  )
}

function getEventNodeId(event: MouseEvent): string | null {
  const target = event.target
  if (!(target instanceof Element)) return null
  const element = target.closest<HTMLElement>('[data-pooka-node-id]')
  return element?.dataset.pookaNodeId ?? null
}

function getNodeElement(nodeId: string): HTMLElement | null {
  return window.document.querySelector<HTMLElement>(
    `[data-pooka-node-id="${CSS.escape(nodeId)}"]`,
  )
}

function getNodeRect(nodeId: string): PreviewNodeRect | null {
  const element = getNodeElement(nodeId)
  if (!element) return null
  const rect = element.getBoundingClientRect()
  return {
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
  }
}

function postNodeRect(nodeId: string) {
  postMessageToEditor({
    type: 'pooka.preview.nodeRect',
    nodeId,
    rect: getNodeRect(nodeId),
  })
}

function postMessageToEditor(message: EditorPreviewMessage) {
  window.parent.postMessage(message, window.location.origin)
}
