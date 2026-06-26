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
import { LayoutTemplate } from 'lucide-react'
import Link from 'next/link'
import { templates } from '@/lib/page-builder'

export function TemplateCenter() {
  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-primary">
            <LayoutTemplate size={18} />
            <span className="text-sm font-semibold">P1 · 页面模板中心</span>
          </div>
          <h1 className="m-0 text-3xl font-bold tracking-tight">
            从标准模板开始搭建页面
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            先看模板示例，再通过向导生成 PageDocument，最后进入 Editor / Preview / Inspector 工作区。
          </p>
        </header>

        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {templates.map((template) => (
            <Card className="gap-0 overflow-hidden" key={template.kind}>
              <CardHeader className="border-b border-border">
                <div className="flex items-start gap-3">
                  <template.icon className="text-primary" size={20} />
                  <div>
                    <CardTitle>{template.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {template.summary}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="py-5">
                <div className="flex flex-wrap gap-2">
                  {template.badges.map((item) => (
                    <Badge key={item} variant="outline">
                      {item}
                    </Badge>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="justify-between gap-2 border-t border-border">
                <Button asChild variant="secondary">
                  <Link href={`/templates/${template.kind}`}>查看示例</Link>
                </Button>
                <Button asChild>
                  <Link href={`/guide/new?template=${template.kind}`}>使用模板</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </section>

        <section className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle>快速进入现有 CRUD 演示</CardTitle>
              <CardDescription>
                如果你想继续查看当前 MVP 的完整用户管理示例，也可以直接进入已有演示文档。
              </CardDescription>
            </CardHeader>
            <CardFooter className="justify-end">
              <Button asChild variant="secondary">
                <Link href="/editor/document_users?sample=crud">打开 CRUD 演示</Link>
              </Button>
            </CardFooter>
          </Card>
        </section>

        <section className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle>继续编辑</CardTitle>
              <CardDescription>
                如果你已经创建过标准示例文档，可以通过稳定路由继续进入编辑器。
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {templates.map((template) => (
                <Button asChild key={template.kind} variant="outline">
                  <Link href={`/editor/${template.defaults.documentId}`}>
                    {template.title}
                  </Link>
                </Button>
              ))}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  )
}
