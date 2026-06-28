import { createCrudDocument } from '@pooka/document-core'
import { PageRenderer } from '@pooka/renderer-react'

export default function UsersListPage() {
  const doc = createCrudDocument()
  return <PageRenderer document={doc} />
}
