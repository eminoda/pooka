import { Badge } from '@pooka/ui/components/badge'
import { Button } from '@pooka/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@pooka/ui/components/card'
import { ArrowRight, Bot, LayoutTemplate, TableProperties } from 'lucide-react'
import Link from 'next/link'

export function ExampleCrudPage() {
  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <Card className="overflow-hidden border-border/80">
            <CardHeader className="border-b border-border/80 bg-muted/30">
              <div className="flex items-center gap-2 text-primary">
                <LayoutTemplate size={18} />
                <span className="text-sm font-semibold">Example / CRUD</span>
              </div>
              <CardTitle className="text-3xl tracking-tight">
                Use one complete CRUD flow as the MVP example surface
              </CardTitle>
              <CardDescription className="max-w-3xl text-sm leading-6">
                The external product entry stays focused on one coherent example:
                list, detail, create, and edit are treated as route states inside a
                single resource flow, not separate template showcase pages.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 py-6">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">list</Badge>
                <Badge variant="outline">detail</Badge>
                <Badge variant="outline">create</Badge>
                <Badge variant="outline">edit</Badge>
                <Badge variant="outline">rowActions</Badge>
                <Badge variant="outline">dialog + form</Badge>
              </div>

              <div className="rounded-2xl border border-border/80 bg-muted/40 p-4 text-sm text-muted-foreground">
                <p className="m-0">Recommended information architecture:</p>
                <p className="m-0 mt-2">
                  `CRUD` is the public example. `list / detail / create / edit`
                  remain internal document template primitives for the editor,
                  tool gateway, and AI orchestration.
                </p>
              </div>
            </CardContent>
            <CardFooter className="flex flex-wrap justify-start gap-3 border-t border-border/80">
              <Button asChild>
                <Link href="/users">
                  Open users CRUD
                  <ArrowRight size={16} />
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/playground/crud">
                  Open playground
                </Link>
              </Button>
            </CardFooter>
          </Card>

          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bot size={16} />
                AI editing route
              </CardTitle>
              <CardDescription>
                Keep `documentId`-based editor links for stable document identity,
                history, and future persistence.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p className="m-0">Public example route: `/example/crud`</p>
              <p className="m-0">Playground route: `/playground/crud`</p>
              <p className="m-0">Business demo route: `/users`</p>
              <p className="m-0">Document playground route: `/playground/[documentId]`</p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: 'List',
              description:
                'The list state should land on the resource main page rather than a separate template page.',
              href: '/users',
            },
            {
              title: 'Detail',
              description:
                'Detail belongs to a record route and should be reached from the list flow.',
              href: '/users/1',
            },
            {
              title: 'Create',
              description:
                'Create can be a dialog or a dedicated route; the demo keeps both options open.',
              href: '/users/create',
            },
            {
              title: 'Edit',
              description:
                'Edit is part of the same CRUD chain and should not be a separate example catalog entry.',
              href: '/users/1/edit',
            },
          ].map((item) => (
            <Card className="border-border/80" key={item.title}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TableProperties size={16} />
                  {item.title}
                </CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Button asChild className="w-full" variant="outline">
                  <Link href={item.href}>Open route</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </section>
      </div>
    </main>
  )
}
