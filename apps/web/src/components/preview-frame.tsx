'use client'

import type { EditorPreviewMessage, PageDocument } from '@pooka/protocol'
import { useEffect, useRef } from 'react'
import type {
  EditorSelectionState,
  EditorViewportState,
} from './playground-editor-state'

interface PreviewFrameProps {
  document: PageDocument
  selection: EditorSelectionState
  viewport: EditorViewportState
  revealRequest: { nodeId: string; nonce: number } | null
  onHoverNode(nodeId: string | null): void
  onSelectNode(nodeId: string): void
  onHoverOverlayChange(overlay: EditorViewportState['hoverOverlay']): void
  onSelectedOverlayChange(overlay: EditorViewportState['selectedOverlay']): void
}

const deviceWidths = {
  desktop: '100%',
  tablet: '820px',
  mobile: '390px',
} as const

export function PreviewFrame({
  document,
  selection,
  viewport,
  revealRequest,
  onHoverNode,
  onSelectNode,
  onHoverOverlayChange,
  onSelectedOverlayChange,
}: PreviewFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null)

  function sendDocument() {
    const message: EditorPreviewMessage = {
      type: 'pooka.preview.document',
      document,
    }
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin)
  }

  function sendSelection() {
    const message: EditorPreviewMessage = {
      type: 'pooka.preview.selection',
      selectedNodeId: selection.selectedNodeId,
      hoveredNodeId: selection.hoveredNodeId,
    }
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin)
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(sendDocument, 24)
    return () => window.clearTimeout(timeoutId)
  }, [document])

  useEffect(() => {
    const timeoutId = window.setTimeout(sendSelection, 24)
    return () => window.clearTimeout(timeoutId)
  }, [selection.hoveredNodeId, selection.selectedNodeId])

  useEffect(() => {
    if (!revealRequest) return
    const message: EditorPreviewMessage = {
      type: 'pooka.preview.revealNode',
      nodeId: revealRequest.nodeId,
    }
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin)
  }, [revealRequest])

  useEffect(() => {
    function receive(event: MessageEvent<EditorPreviewMessage>) {
      if (event.origin !== window.location.origin) return
      if (event.data.type === 'pooka.preview.nodeHover') {
        onHoverNode(event.data.nodeId)
        onHoverOverlayChange({
          nodeId: event.data.nodeId,
          visible: Boolean(event.data.nodeId && event.data.rect),
          rect: event.data.rect ?? null,
        })
      }
      if (event.data.type === 'pooka.preview.nodeSelect') {
        onSelectNode(event.data.nodeId)
        onSelectedOverlayChange({
          nodeId: event.data.nodeId,
          visible: Boolean(event.data.rect),
          rect: event.data.rect ?? null,
        })
      }
      if (event.data.type === 'pooka.preview.nodeRect') {
        const overlay = {
          nodeId: event.data.nodeId,
          visible: Boolean(event.data.rect),
          rect: event.data.rect,
        }
        if (event.data.nodeId === selection.selectedNodeId) {
          onSelectedOverlayChange(overlay)
        } else {
          onHoverOverlayChange(overlay)
        }
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [
    onHoverNode,
    onHoverOverlayChange,
    onSelectNode,
    onSelectedOverlayChange,
    selection.selectedNodeId,
  ])

  return (
    <div className="relative flex h-full min-h-0 justify-center overflow-auto bg-muted/40 p-3">
      <div
        className="relative h-full min-h-0 overflow-hidden rounded-lg border border-border bg-background shadow-sm"
        style={{
          width: deviceWidths[viewport.device],
          transform: `scale(${viewport.zoom})`,
          transformOrigin: 'top center',
        }}
      >
        <iframe
          className="h-full min-h-0 w-full border-0 bg-background"
          onLoad={() => {
            sendDocument()
            sendSelection()
          }}
          ref={frameRef}
          src="/preview"
          title="PageDocument Preview"
        />
        {viewport.hoverOverlay.visible && viewport.hoverOverlay.rect ? (
          <div
            className="pointer-events-none absolute z-40 rounded-md border border-sky-300 bg-sky-100/20"
            style={{
              left: viewport.hoverOverlay.rect.x,
              top: viewport.hoverOverlay.rect.y,
              width: viewport.hoverOverlay.rect.width,
              height: viewport.hoverOverlay.rect.height,
            }}
          >
            <span className="absolute left-0 top-0 -translate-y-full rounded-t-md bg-sky-200 px-2 py-0.5 text-[11px] font-medium text-sky-800">
              {viewport.hoverOverlay.nodeId}
            </span>
          </div>
        ) : null}
        {viewport.selectedOverlay.visible && viewport.selectedOverlay.rect ? (
          <div
            className="pointer-events-none absolute z-50 rounded-md border-2 border-primary bg-primary/10 shadow-[0_0_0_9999px_rgba(15,23,42,0.04)]"
            style={{
              left: viewport.selectedOverlay.rect.x,
              top: viewport.selectedOverlay.rect.y,
              width: viewport.selectedOverlay.rect.width,
              height: viewport.selectedOverlay.rect.height,
            }}
          >
            <span className="absolute left-0 top-0 -translate-y-full rounded-t-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
              {viewport.selectedOverlay.nodeId}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}
