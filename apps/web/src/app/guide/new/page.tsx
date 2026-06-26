import { notFound } from 'next/navigation'
import { NewPageGuide } from '@/components/new-page-guide'
import { getTemplate } from '@/lib/page-builder'

interface NewGuidePageProps {
  searchParams: Promise<{ template?: string }>
}

export default async function NewGuidePage({
  searchParams,
}: NewGuidePageProps) {
  const { template: kind } = await searchParams
  const template = kind ? getTemplate(kind) : undefined
  if (!template) notFound()
  return <NewPageGuide template={template} />
}
