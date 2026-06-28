import { buildDocumentFromTemplate, getTemplate } from '@/lib/page-builder'
import { PageRenderer } from '@pooka/renderer-react'
import { Button } from '@pooka/ui/components/button'
import Link from 'next/link'
import { notFound } from 'next/navigation'

interface TemplatePreviewPageProps {
  params: Promise<{ kind: string }>
}

export default async function TemplatePreviewPage({
  params,
}: TemplatePreviewPageProps) {
  const { kind } = await params
  const template = getTemplate(kind)
  if (!template) notFound()

  const document = buildDocumentFromTemplate(
    template.kind,
    template.defaults.title,
    template.defaults.documentId,
  )

  return (
    <main className="grid gap-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="m-0 text-sm font-semibold text-primary">Template Preview</p>
          <h1 className="m-0 mt-1 text-2xl font-bold">{template.title}</h1>
          <p className="mb-0 mt-2 text-sm text-muted-foreground">
            {template.summary}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary">
            <Link href="/templates">返回模板中心</Link>
          </Button>
          <Button asChild>
            <Link href={`/playground/${template.defaults.documentId}?template=${template.kind}`}>
              用此模板创建
            </Link>
          </Button>
        </div>
      </header>
      <section className="rounded-xl border border-border bg-background p-5">
        <PageRenderer document={document} />
      </section>
    </main>
  )
}
