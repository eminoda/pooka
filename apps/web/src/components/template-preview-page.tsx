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
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { getTemplate, type TemplateDescriptor } from '@/lib/page-builder'

export function TemplatePreviewPage({
  template,
}: {
  template: TemplateDescriptor
}) {
  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-3">
          <Button asChild variant="secondary">
            <Link href="/templates">
              <ArrowLeft size={16} />
              返回模板中心
            </Link>
          </Button>
          <Badge variant="outline">模板示例</Badge>
        </div>

        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-3">
              <template.icon className="text-primary" size={20} />
              <div>
                <CardTitle>{template.title}</CardTitle>
                <CardDescription>{template.summary}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 py-6">
            <div>
              <div className="mb-2 text-sm font-medium">默认生成参数</div>
              <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                <div>页面标题：{template.defaults.title}</div>
                <div>Document ID：{template.defaults.documentId}</div>
              </div>
            </div>
            <div>
              <div className="mb-2 text-sm font-medium">模板能力</div>
              <div className="flex flex-wrap gap-2">
                {template.badges.map((item) => (
                  <Badge key={item} variant="outline">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-end gap-2 border-t border-border">
            <Button asChild variant="secondary">
              <Link href={`/editor/${template.defaults.documentId}?template=${template.kind}&title=${encodeURIComponent(template.defaults.title)}`}>
                直接打开默认示例
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/guide/new?template=${template.kind}`}>
                使用这个模板
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </main>
  )
}

export function resolveTemplateOrThrow(kind: string) {
  const template = getTemplate(kind)
  if (!template) throw new Error(`Unknown template: ${kind}`)
  return template
}
