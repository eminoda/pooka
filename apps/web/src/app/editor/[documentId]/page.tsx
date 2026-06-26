import { buildDocumentFromTemplate, buildSampleDocument, getTemplate } from '@/lib/page-builder'
import { EditorShell } from '@/components/editor-shell'
import { FileSystemStorageAdapter } from '@pooka/storage'
import { pageDocumentSchema, type PageDocument } from '@pooka/protocol'
import path from 'node:path'

const storage = new FileSystemStorageAdapter(
  path.resolve(process.cwd(), '..', '..', '.data'),
)

interface EditorPageProps {
  params: Promise<{ documentId: string }>
  searchParams: Promise<{
    sample?: string
    template?: string
    title?: string
  }>
}

export default async function EditorPage({
  params,
  searchParams,
}: EditorPageProps) {
  const { documentId } = await params
  const { sample, template: templateKind, title } = await searchParams

  let initialDocument: PageDocument | undefined

  if (!sample) {
    const storedDocument = await storage.read<PageDocument>({
      type: 'document',
      id: documentId,
    })

    if (storedDocument) {
      const parsed = pageDocumentSchema.safeParse(storedDocument)
      if (parsed.success) initialDocument = parsed.data as PageDocument
    }
  }

  if (!initialDocument && sample) {
    initialDocument = buildSampleDocument(sample)
  } else if (!initialDocument && templateKind) {
    const template = getTemplate(templateKind)
    if (template) {
      initialDocument = buildDocumentFromTemplate(
        template.kind,
        title?.trim() || template.defaults.title,
        documentId,
      )
    }
  }

  initialDocument ??= buildSampleDocument('crud')

  return <EditorShell initialDocument={initialDocument} />
}
