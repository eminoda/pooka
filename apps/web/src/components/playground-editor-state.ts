'use client'

import { useCallback, useMemo, useState } from 'react'

export type EditorPanelId =
  | 'chat'
  | 'preview'
  | 'inspector'
  | 'ast-tree'
  | 'properties'

export type EditorSelectionSource =
  | 'preview'
  | 'ast-tree'
  | 'inspector'
  | 'properties'
  | 'system'

export interface EditorSelectionState {
  selectedNodeId: string | null
  hoveredNodeId: string | null
  focusedPanel: EditorPanelId | null
  selectionSource: EditorSelectionSource | null
}

export interface EditorOverlayRect {
  x: number
  y: number
  width: number
  height: number
}

export interface EditorOverlayState {
  nodeId: string | null
  visible: boolean
  rect: EditorOverlayRect | null
}

export type EditorPreviewDevice = 'desktop' | 'tablet' | 'mobile'

export interface EditorViewportState {
  device: EditorPreviewDevice
  zoom: number
  scrollX: number
  scrollY: number
  selectedOverlay: EditorOverlayState
  hoverOverlay: EditorOverlayState
}

export interface PlaygroundEditorState {
  selection: EditorSelectionState
  viewport: EditorViewportState
}

const defaultSelectionState: EditorSelectionState = {
  selectedNodeId: null,
  hoveredNodeId: null,
  focusedPanel: null,
  selectionSource: null,
}

const defaultViewportState: EditorViewportState = {
  device: 'desktop',
  zoom: 1,
  scrollX: 0,
  scrollY: 0,
  selectedOverlay: {
    nodeId: null,
    visible: false,
    rect: null,
  },
  hoverOverlay: {
    nodeId: null,
    visible: false,
    rect: null,
  },
}

export function usePlaygroundEditorState() {
  const [selection, setSelection] = useState<EditorSelectionState>(
    defaultSelectionState,
  )
  const [viewport, setViewport] = useState<EditorViewportState>(
    defaultViewportState,
  )

  const selectNode = useCallback(
    (nodeId: string | null, source: EditorSelectionSource) => {
      setSelection((current) => ({
        ...current,
        selectedNodeId: nodeId,
        selectionSource: source,
      }))
    },
    [],
  )

  const hoverNode = useCallback((nodeId: string | null) => {
    setSelection((current) => ({
      ...current,
      hoveredNodeId: nodeId,
    }))
  }, [])

  const focusPanel = useCallback((panel: EditorPanelId | null) => {
    setSelection((current) => ({
      ...current,
      focusedPanel: panel,
    }))
  }, [])

  const updateViewport = useCallback((changes: Partial<EditorViewportState>) => {
    setViewport((current) => ({
      ...current,
      ...changes,
      selectedOverlay: changes.selectedOverlay ?? current.selectedOverlay,
      hoverOverlay: changes.hoverOverlay ?? current.hoverOverlay,
    }))
  }, [])

  const setSelectedOverlay = useCallback((overlay: EditorOverlayState) => {
    setViewport((current) => ({
      ...current,
      selectedOverlay: overlay,
    }))
  }, [])

  const setHoverOverlay = useCallback((overlay: EditorOverlayState) => {
    setViewport((current) => ({
      ...current,
      hoverOverlay: overlay,
    }))
  }, [])

  const resetSelection = useCallback((source: EditorSelectionSource = 'system') => {
    setSelection({
      ...defaultSelectionState,
      selectionSource: source,
    })
    setViewport((current) => ({
      ...current,
      selectedOverlay: defaultViewportState.selectedOverlay,
      hoverOverlay: defaultViewportState.hoverOverlay,
    }))
  }, [])

  return useMemo(
    () => ({
      state: {
        selection,
        viewport,
      } satisfies PlaygroundEditorState,
      actions: {
        selectNode,
        hoverNode,
        focusPanel,
        updateViewport,
        setSelectedOverlay,
        setHoverOverlay,
        resetSelection,
      },
    }),
    [
      focusPanel,
      hoverNode,
      resetSelection,
      selectNode,
      selection,
      setHoverOverlay,
      setSelectedOverlay,
      updateViewport,
      viewport,
    ],
  )
}
