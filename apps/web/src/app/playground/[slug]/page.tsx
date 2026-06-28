import { buildDocumentFromTemplate, buildSampleDocument, getTemplate } from '@/lib/page-builder'
import { PlaygroundShell } from '@/components/playground-shell'
import { FileSystemStorageAdapter } from '@pooka/storage'
import { notFound } from 'next/navigation'
import { pageDocumentSchema, type PageDocument } from '@pooka/protocol'
import path from 'node:path'

const storage = new FileSystemStorageAdapter(
  path.resolve(process.cwd(), '..', '..', '.data'),
)

interface PlaygroundPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{
    sample?: string
    template?: string
    title?: string
  }>
}

export default async function PlaygroundPage({
  params,
  searchParams,
}: PlaygroundPageProps) {
  const { slug } = await params
  const { sample, template: templateKind, title } = await searchParams

  if (slug === 'crud') {
    return <PlaygroundShell initialDocument={buildSampleDocument('crud')} />
  }

  const inferredTemplate = templateKind
    ? getTemplate(templateKind)
    : getTemplateByDocumentId(slug)

  let initialDocument: PageDocument | undefined

  if (!sample) {
    const storedDocument = await storage.read<PageDocument>({
      type: 'document',
      id: slug,
    })

    if (storedDocument) {
      const parsed = pageDocumentSchema.safeParse(storedDocument)
      if (parsed.success) initialDocument = parsed.data as PageDocument
    }
  }

  if (!initialDocument && sample) {
    initialDocument = buildSampleDocument(sample)
  } else if (!initialDocument && inferredTemplate) {
    initialDocument = buildDocumentFromTemplate(
      inferredTemplate.kind,
      title?.trim() || inferredTemplate.defaults.title,
      slug,
    )
  }

  if (!initialDocument) {
    notFound()
  }

  return <PlaygroundShell initialDocument={initialDocument} />
}

function getTemplateByDocumentId(documentId: string) {
  return ['list', 'detail', 'create', 'edit']
    .map((kind) => getTemplate(kind))
    .find((template) => template?.defaults.documentId === documentId)
}
