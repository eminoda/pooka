import { templates } from '@/lib/page-builder'
import { Badge } from '@pooka/ui/components/badge'
import { Button } from '@pooka/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@pooka/ui/components/card'
import Link from 'next/link'

export default function NewPageGuidePage() {
  return (
    <main className="grid gap-6">
      <header>
        <p className="m-0 text-sm font-semibold text-primary">New Page Guide</p>
        <h1 className="m-0 mt-1 text-2xl font-bold">新建页面向导</h1>
        <p className="mb-0 mt-2 text-sm text-muted-foreground">
          选择一个模板后进入 Playground，可继续通过聊天、JSON Inspector 和预览迭代页面。
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        {templates.map((template, index) => {
          const Icon = template.icon
          return (
            <Card key={template.kind}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Badge>{index + 1}</Badge>
                  <Icon size={18} />
                  <CardTitle>{template.title}</CardTitle>
                </div>
                <CardDescription>{template.summary}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button asChild>
                  <Link
                    href={`/playground/${template.defaults.documentId}?template=${template.kind}`}
                  >
                    创建 {template.defaults.title}
                  </Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href={`/templates/${template.kind}`}>先预览</Link>
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </section>
    </main>
  )
}
