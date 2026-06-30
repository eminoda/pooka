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
          使用 3 个步骤快速创建页面：选择模板 → 进入 Playground → 使用 AI 和 Inspector 完成迭代。
        </p>
      </header>

      <section className="grid gap-4 lg:grid-cols-3">
        {[
          {
            step: 1,
            title: '选择样例模板',
            description: '从 CRUD / Create / Detail / Edit 中选一个作为起点。',
            actionLabel: '打开 Templates 总览',
            href: '/templates',
          },
          {
            step: 2,
            title: '进入 Playground 调整',
            description: '在 Playground 中切换模板并实时预览结构、数据和交互。',
            actionLabel: '打开 Playground',
            href: '/playground/crud',
          },
          {
            step: 3,
            title: '使用 AI 与 Inspector 微调',
            description: '通过 Chat、AST Inspector、导入导出完成最后的页面迭代。',
            actionLabel: '打开 CRUD Playground',
            href: '/playground/crud?template=crud',
          },
        ].map((item) => (
          <Card key={item.step}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Badge>{item.step}</Badge>
                <CardTitle>{item.title}</CardTitle>
              </div>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link href={item.href}>{item.actionLabel}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>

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
              <CardContent className="grid gap-2">
                <Button asChild size="sm">
                  <Link href={`/playground/crud?template=${template.kind}`}>
                    在 Playground 使用
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </section>
    </main>
  )
}
