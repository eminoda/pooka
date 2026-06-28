import { ProductShell } from '@/components/product-shell'
import type { ReactNode } from 'react'

export default function GuideLayout({ children }: { children: ReactNode }) {
  return <ProductShell>{children}</ProductShell>
}
