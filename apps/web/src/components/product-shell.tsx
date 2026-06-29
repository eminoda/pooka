'use client'

import { Badge } from '@pooka/ui/components/badge'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@pooka/ui/components/breadcrumb'
import { cn } from '@pooka/ui/lib/utils'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

interface ProductShellProps {
  children: ReactNode
}

interface ShellCrumb {
  label: string
  href?: string
}

const navItems = [
  { href: '/example/crud', label: 'Example' },
  { href: '/templates', label: 'Templates' },
  { href: '/guide/new', label: 'New Page' },
  { href: '/playground/crud', label: 'Playground' },
  { href: '/users', label: 'Users' },
]

function getBreadcrumbs(pathname: string): ShellCrumb[] {
  if (pathname === '/example' || pathname === '/example/crud') {
    return [{ label: 'Example' }, { label: 'CRUD' }]
  }

  if (pathname.startsWith('/example/')) {
    const kind = pathname.split('/')[2] ?? ''
    return [
      { label: 'Example', href: '/example/crud' },
      { label: kind ? kind.toUpperCase() : 'CRUD' },
    ]
  }

  if (pathname === '/templates') {
    return [{ label: 'Templates' }, { label: 'Center' }]
  }

  if (pathname.startsWith('/templates/')) {
    const kind = pathname.split('/')[2] ?? ''
    return [
      { label: 'Templates', href: '/templates' },
      { label: kind ? kind.toUpperCase() : 'Preview' },
    ]
  }

  if (pathname === '/guide/new') {
    return [{ label: 'Guide' }, { label: 'New Page' }]
  }

  if (pathname === '/playground' || pathname === '/playground/crud') {
    return [{ label: 'Playground' }, { label: 'CRUD' }]
  }

  if (pathname.startsWith('/playground/')) {
    const mode = pathname.split('/')[2] ?? ''
    return [
      { label: 'Playground', href: '/playground/crud' },
      { label: mode ? mode.toUpperCase() : 'CRUD' },
    ]
  }

  if (pathname === '/users') {
    return [{ label: 'Users' }, { label: 'List' }]
  }

  if (pathname === '/users/create') {
    return [
      { label: 'Users', href: '/users' },
      { label: 'Create' },
    ]
  }

  const editMatch = pathname.match(/^\/users\/([^/]+)\/edit$/)
  if (editMatch) {
    return [
      { label: 'Users', href: '/users' },
      { label: `Detail #${editMatch[1]}`, href: `/users/${editMatch[1]}` },
      { label: 'Edit' },
    ]
  }

  const detailMatch = pathname.match(/^\/users\/([^/]+)$/)
  if (detailMatch) {
    return [
      { label: 'Users', href: '/users' },
      { label: `Detail #${detailMatch[1]}` },
    ]
  }

  return [{ label: 'Workspace' }]
}

export function ProductShell({ children }: ProductShellProps) {
  const pathname = usePathname()
  const breadcrumbs = getBreadcrumbs(pathname)
  const fullWidth = pathname.startsWith('/playground')

  return (
    <main
      className={cn(
        'min-h-screen bg-background',
        fullWidth && 'flex h-screen flex-col overflow-hidden',
      )}
    >
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur">
        <div
          className={cn(
            'mx-auto flex w-full items-center justify-between gap-4 px-5 py-3 md:px-8',
            fullWidth ? 'max-w-none' : 'max-w-[1600px]',
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <Link className="text-base font-semibold tracking-tight" href="/example/crud">
              Pooka
            </Link>
            <Badge variant="outline">MVP</Badge>
          </div>

          <nav className="flex flex-wrap items-center gap-1">
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href === '/example/crud' && pathname.startsWith('/example')) ||
                (item.href === '/templates' && pathname.startsWith('/templates')) ||
                (item.href === '/guide/new' && pathname.startsWith('/guide')) ||
                (item.href === '/playground/crud' &&
                  pathname.startsWith('/playground')) ||
                (item.href === '/users' && pathname.startsWith('/users'))

              return (
                <Link
                  key={item.href}
                  className={cn(
                    'rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                    active && 'bg-accent text-accent-foreground',
                  )}
                  href={item.href}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </header>

      <div
        className={cn(
          'mx-auto w-full py-4',
          fullWidth ? 'max-w-none px-4' : 'max-w-[1600px] px-5 md:px-8',
        )}
      >
        <Breadcrumb>
          <BreadcrumbList>
            {breadcrumbs.map((item, index) => (
              <div className="contents" key={`${item.label}-${index}`}>
                <BreadcrumbItem>
                  {index === breadcrumbs.length - 1 ? (
                    <BreadcrumbPage>{item.label}</BreadcrumbPage>
                  ) : item.href ? (
                    <BreadcrumbLink asChild>
                      <Link href={item.href}>{item.label}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage>{item.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
                {index < breadcrumbs.length - 1 ? <BreadcrumbSeparator /> : null}
              </div>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div
        className={cn(
          'mx-auto w-full',
          fullWidth
            ? 'min-h-0 flex-1 overflow-hidden max-w-none px-0 pb-0'
            : 'max-w-[1600px] px-5 pb-8 md:px-8',
        )}
      >
        {children}
      </div>
    </main>
  )
}
