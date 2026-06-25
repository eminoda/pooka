import { createCrudDocument } from '@pooka/document-core'
import { EditorShell } from '@/components/editor-shell'

export default function HomePage() {
  return <EditorShell initialDocument={createCrudDocument()} />
}
