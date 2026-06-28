import { createDetailDocument } from '@pooka/document-core'
import { PageRenderer } from '@pooka/renderer-react'

interface UsersDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function UsersDetailPage({
  params,
}: UsersDetailPageProps) {
  const { id } = await params
  const doc = createDetailDocument({ title: `用户详情 #${id}` })
  return <PageRenderer document={doc} />
}
