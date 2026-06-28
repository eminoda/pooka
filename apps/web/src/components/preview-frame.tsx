'use client'

import type { EditorPreviewMessage, PageDocument } from '@pooka/protocol'
import { useEffect, useRef } from 'react'

export function PreviewFrame({ document }: { document: PageDocument }) {
  const frameRef = useRef<HTMLIFrameElement>(null)

  function sendDocument() {
    const message: EditorPreviewMessage = {
      type: 'pooka.preview.document',
      document,
    }
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin)
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(sendDocument, 24)
    return () => window.clearTimeout(timeoutId)
  }, [document])

  return (
    <iframe
      className="h-full min-h-[620px] w-full border-0 bg-background"
      onLoad={sendDocument}
      ref={frameRef}
      src="/preview"
      title="PageDocument Preview"
    />
  )
}
