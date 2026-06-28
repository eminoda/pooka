import { createCreateDocument } from '@pooka/document-core'
import { PageRenderer } from '@pooka/renderer-react'

export default function UsersCreatePage() {
  const doc = createCreateDocument({ title: '新建用户' })
  return <PageRenderer document={doc} />
}
