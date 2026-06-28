import { notFound, redirect } from 'next/navigation'
import { ExampleCrudPage } from '@/components/example-crud-page'

interface ExampleModePageProps {
  params: Promise<{ mode: string }>
}

const legacyModeRedirects: Record<string, string> = {
  list: '/users',
  detail: '/users/1',
  create: '/users/create',
  edit: '/users/1/edit',
}

export default async function ExampleModePage({
  params,
}: ExampleModePageProps) {
  const { mode } = await params

  if (mode === 'crud') {
    return <ExampleCrudPage />
  }

  const target = legacyModeRedirects[mode]
  if (target) {
    redirect(target)
  }

  notFound()
}
