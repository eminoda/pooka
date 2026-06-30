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
import { LayoutTemplate, Route } from 'lucide-react'
import Link from 'next/link'

const exampleModes = ['crud', 'create', 'detail', 'edit'] as const
type ExampleMode = typeof exampleModes[number]

const modeMeta: Record<ExampleMode, {
  title: string
  subtitle: string
  description: string
  badges: string[]
  playgroundHref: string
  restRoutes: string[]
  goals: string[]
  keyNodes: string[]
  keyActions: string[]
}> = {
  crud: {
    title: 'Templates / CRUD',
    subtitle: '列表 + 详情 + 创建 + 编辑的一体化样例',
    description:
      '默认走 Dialog 操作流，支持从同一入口切换到 Create / Detail / Edit 的页面模式。',
    badges: ['list', 'detail', 'create', 'edit', 'dialog(default)', 'page-switch'],
    playgroundHref: '/playground/crud?template=crud',
    restRoutes: ['/playground/crud?template=crud'],
    goals: [
      '作为完整业务流的起点模板',
      '演示 row actions 与 dialog/page 双形态切换',
      '用于快速验证 query、action、eventBinding 的协作',
    ],
    keyNodes: ['data-table', 'dialog(create/edit/detail)', 'form', 'descriptions', 'tabs'],
    keyActions: ['runtime.dialog.open/close', 'runtime.form.setValues', 'data.command', 'runtime.navigate'],
  },
  create: {
    title: 'Templates / Create',
    subtitle: '空表单创建页样例',
    description:
      '面向新增流程，聚焦主表单输入、提交状态和反馈提示。适合作为 create 页面模板起点。',
    badges: ['form', 'empty-values', 'submit', 'toast'],
    playgroundHref: '/playground/crud?template=create',
    restRoutes: ['/playground/crud?template=create'],
    goals: [
      '提供空表单创建流程',
      '强调提交状态与成功/失败反馈',
      '可扩展为多段表单和分步创建',
    ],
    keyNodes: ['form', 'field', 'section', 'heading', 'text'],
    keyActions: ['runtime.form.setSubmitting', 'runtime.form.setValues', 'feedback.toast'],
  },
  detail: {
    title: 'Templates / Detail',
    subtitle: '只读详情页样例',
    description:
      '强调信息展示与阅读，不承担编辑提交动作，可扩展描述区、卡片区和指标区。',
    badges: ['read-only', 'descriptions', 'section', 'context'],
    playgroundHref: '/playground/crud?template=detail',
    restRoutes: ['/playground/crud?template=detail', '/playground/crud?template=detail&recordId={id}'],
    goals: [
      '聚焦只读详情展示',
      '将信息按摘要/业务上下文分区展示',
      '作为编辑页和操作流程的前置阅读页',
    ],
    keyNodes: ['descriptions', 'card', 'section', 'grid'],
    keyActions: ['runtime.navigate (from CRUD)', 'data binding for read-only panels'],
  },
  edit: {
    title: 'Templates / Edit',
    subtitle: '数据回显编辑页样例',
    description:
      '强调已存在数据回显与修改保存，适合作为 edit 页面模板起点。',
    badges: ['form', 'prefill', 'update', 'context-panel'],
    playgroundHref: '/playground/crud?template=edit',
    restRoutes: ['/playground/crud?template=edit', '/playground/crud?template=edit&recordId={id}'],
    goals: [
      '提供回显后的编辑流程',
      '支持保存、取消、二次校验',
      '与 detail/create 保持一致结构便于切换',
    ],
    keyNodes: ['form', 'field', 'section', 'grid', 'text'],
    keyActions: ['runtime.form.setValues (prefill)', 'runtime.form.setSubmitting', 'feedback.toast', 'runtime.navigate'],
  },
}

function ExampleModeCard({ mode }: { mode: ExampleMode }) {
  const meta = modeMeta[mode]
  return (
    <Card className="overflow-hidden border-border/80">
      <CardHeader className="border-b border-border/80 bg-muted/30">
        <div className="flex items-center gap-2 text-primary">
          <LayoutTemplate size={18} />
          <span className="text-sm font-semibold">{meta.title}</span>
        </div>
        <CardTitle className="text-2xl tracking-tight">{meta.subtitle}</CardTitle>
        <CardDescription className="max-w-3xl text-sm leading-6">
          {meta.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 py-6 lg:grid-cols-[2fr_1fr]">
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            {meta.badges.map((badge) => (
              <Badge key={badge} variant="outline">
                {badge}
              </Badge>
            ))}
          </div>
          <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
            <p className="m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              实用场景
            </p>
            <ul className="m-0 mt-2 grid gap-1.5 pl-4 text-sm text-muted-foreground">
              {meta.goals.map((goal) => (
                <li key={goal}>{goal}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-border/70 bg-background p-3">
            <p className="m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              关键组件（页面中间结构）
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {meta.keyNodes.map((node) => (
                <Badge key={node} variant="outline">
                  {node}
                </Badge>
              ))}
            </div>
            <p className="m-0 mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              关键动作组件
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {meta.keyActions.map((action) => (
                <Badge key={action} variant="outline">
                  {action}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border/70 bg-background p-3">
          <p className="m-0 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Route size={14} />
            推荐入口
          </p>
          <div className="mt-2 grid gap-1 text-sm text-muted-foreground">
            {meta.restRoutes.map((route) => (
              <code className="rounded bg-muted/60 px-2 py-1" key={route}>
                {route}
              </code>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap justify-start gap-3 border-t border-border/80">
        <Button asChild>
          <Link href={meta.playgroundHref}>进入 Playground</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

export function ExampleShowcasePage() {
  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="rounded-xl border border-border/80 bg-muted/20 p-5">
          <p className="m-0 text-sm font-semibold text-primary">Templates</p>
          <h1 className="m-0 mt-1 text-2xl font-bold">页面模板总览</h1>
          <p className="m-0 mt-2 text-sm text-muted-foreground">
            这里集中展示 CRUD / Create / Detail / Edit 四种模板。点击后直接进入 Playground 查看真实渲染和交互。
          </p>
        </header>

        <section className="grid gap-5">
          {exampleModes.map((mode) => (
            <ExampleModeCard key={mode} mode={mode} />
          ))}
        </section>
      </div>
    </main>
  )
}

export function ExampleModePage({ mode }: { mode: ExampleMode }) {
  return <ExampleModeCard mode={mode} />
}
