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

const sampleModes = ['crud', 'create', 'detail', 'edit'] as const
type SampleMode = typeof sampleModes[number]

function toSampleMode(value?: string): SampleMode | undefined {
  if (!value) return undefined
  return sampleModes.find((mode) => mode === value)
}

export default async function PlaygroundPage({
  params,
  searchParams,
}: PlaygroundPageProps) {
  const { slug } = await params
  const { sample, template: templateKind, title } = await searchParams
  const sampleMode = toSampleMode(
    slug === 'crud'
      ? templateKind ?? sample ?? 'crud'
      : sample ?? slug,
  )

  if (sampleMode) {
    return (
      <PlaygroundShell
        key={`sample:${sampleMode}`}
        initialDocument={buildSampleDocument(sampleMode)}
        templateSwitcher={{
          current: sampleMode,
          items: [
            { key: 'crud', label: 'CRUD', href: '/playground/crud?template=crud' },
            { key: 'create', label: 'Create', href: '/playground/crud?template=create' },
            { key: 'detail', label: 'Detail', href: '/playground/crud?template=detail' },
            { key: 'edit', label: 'Edit', href: '/playground/crud?template=edit' },
          ],
        }}
      />
    )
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

  return (
    <PlaygroundShell
      key={`doc:${initialDocument.documentId}:${initialDocument.revision}`}
      initialDocument={initialDocument}
    />
  )
}

function getTemplateByDocumentId(documentId: string) {
  return ['list', 'detail', 'create', 'edit']
    .map((kind) => getTemplate(kind))
    .find((template) => template?.defaults.documentId === documentId)
}
