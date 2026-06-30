import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background px-6 py-10 md:px-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="rounded-2xl border border-border bg-muted/30 p-6">
          <p className="m-0 text-sm font-semibold text-primary">Welcome</p>
          <h1 className="m-0 mt-2 text-3xl font-bold tracking-tight">欢迎来到 Pooka</h1>
          <p className="m-0 mt-2 text-sm text-muted-foreground">
            通过 Playground、Templates 和 User 示例快速体验 PageDocument 的设计、渲染与交互流程。
          </p>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: 'Playground',
              description: '进入 CRUD Playground，直接体验模板切换、AI 编辑和实时预览。',
              href: '/playground/crud?template=crud',
              cta: '打开 Playground',
            },
            {
              title: 'Templates',
              description: '浏览 CRUD / Create / Detail / Edit 模板，学习结构后再进入 Playground。',
              href: '/templates',
              cta: '浏览模板',
            },
            {
              title: 'User 示例',
              description: '查看业务示例路由，感受基于模板落地后的页面形态。',
              href: '/users',
              cta: '打开 Users 示例',
            },
          ].map((item) => (
            <Link
              className="rounded-xl border border-border bg-background p-5 text-foreground no-underline transition hover:border-primary/40 hover:shadow-sm"
              href={item.href}
              key={item.title}
            >
              <h2 className="m-0 text-xl font-semibold">{item.title}</h2>
              <p className="m-0 mt-2 text-sm text-muted-foreground">{item.description}</p>
              <p className="m-0 mt-4 text-sm font-medium text-primary">{item.cta} →</p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  )
}
