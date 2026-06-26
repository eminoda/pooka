import { notFound } from 'next/navigation'
import {
  TemplatePreviewPage,
} from '@/components/template-preview-page'
import { getTemplate } from '@/lib/page-builder'

interface TemplatePreviewRouteProps {
  params: Promise<{ kind: string }>
}

export default async function TemplatePreviewRoute({
  params,
}: TemplatePreviewRouteProps) {
  const { kind } = await params
  const template = getTemplate(kind)
  if (!template) notFound()
  return <TemplatePreviewPage template={template} />
}
