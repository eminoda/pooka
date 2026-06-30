import { getTemplate } from '@/lib/page-builder'
import { notFound, redirect } from 'next/navigation'

interface TemplatePreviewPageProps {
  params: Promise<{ kind: string }>
}

export default async function TemplatePreviewPage({
  params,
}: TemplatePreviewPageProps) {
  const { kind } = await params
  if (kind === 'crud') {
    redirect('/playground/crud?template=crud')
  }
  const template = getTemplate(kind)
  if (!template) notFound()
  const mode = template.kind === 'list' ? 'crud' : template.kind
  redirect(`/playground/crud?template=${mode}`)
}
