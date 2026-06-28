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

export default function TemplateCenterPage() {
  return (
    <main className="grid gap-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="m-0 text-sm font-semibold text-primary">Template Center</p>
          <h1 className="m-0 mt-1 text-2xl font-bold">页面模板中心</h1>
          <p className="mb-0 mt-2 text-sm text-muted-foreground">
            从标准 list / detail / create / edit 模板开始创建 PageDocument。
          </p>
        </div>
        <Button asChild>
          <Link href="/guide/new">新建页面向导</Link>
        </Button>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {templates.map((template) => {
          const Icon = template.icon
          return (
            <Card key={template.kind}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Icon size={18} />
                  <CardTitle>{template.title}</CardTitle>
                </div>
                <CardDescription>{template.summary}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex flex-wrap gap-2">
                  {template.badges.map((badge) => (
                    <Badge key={badge} variant="outline">
                      {badge}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href={`/templates/${template.kind}`}>预览</Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary">
                    <Link
                      href={`/playground/${template.defaults.documentId}?template=${template.kind}`}
                    >
                      打开 Playground
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </section>
    </main>
  )
}
