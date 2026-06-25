'use client'

import { createCrudDocument } from '@pooka/document-core'
import type { EditorPreviewMessage, PageDocument } from '@pooka/protocol'
import { PageRenderer } from '@pooka/renderer-react'
import { useEffect, useState } from 'react'

export default function PreviewPage() {
  const [document, setDocument] = useState<PageDocument>(createCrudDocument())

  useEffect(() => {
    function receive(event: MessageEvent<EditorPreviewMessage>) {
      if (event.origin !== window.location.origin) return
      if (event.data.type === 'pooka.preview.document') {
        setDocument(event.data.document)
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])

  return (
    <main className="min-h-screen bg-background p-5">
      <PageRenderer document={document} />
    </main>
  )
}
