import { createEditDocument } from '@pooka/document-core'
import { PageRenderer } from '@pooka/renderer-react'

interface UsersEditPageProps {
  params: Promise<{ id: string }>
}

export default async function UsersEditPage({
  params,
}: UsersEditPageProps) {
  const { id } = await params
  const doc = createEditDocument({ title: `编辑用户 #${id}` })
  return <PageRenderer document={doc} />
}
