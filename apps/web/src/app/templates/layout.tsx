import { ProductShell } from '@/components/product-shell'
import type { ReactNode } from 'react'

export default function TemplatesLayout({ children }: { children: ReactNode }) {
  return <ProductShell>{children}</ProductShell>
}
