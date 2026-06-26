'use client'

import { buildDocumentFromTemplate, normalizeDocumentId, type TemplateDescriptor } from '@/lib/page-builder'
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
import { Input } from '@pooka/ui/components/input'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function NewPageGuide({
  template,
}: {
  template: TemplateDescriptor
}) {
  const router = useRouter()
  const [title, setTitle] = useState(template.defaults.title)
  const [documentId, setDocumentId] = useState(template.defaults.documentId)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const normalizedId = normalizeDocumentId(documentId)

  async function handleCreate() {
    if (!title.trim() || !normalizedId || submitting) return
    setSubmitting(true)
    setError(null)

    const document = buildDocumentFromTemplate(
      template.kind,
      title.trim(),
      normalizedId,
    )

    const response = await fetch(`/api/documents/${normalizedId}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(document),
    })

    if (!response.ok) {
      setError('创建文档失败，请稍后重试。')
      setSubmitting(false)
      return
    }

    router.push(`/editor/${normalizedId}`)
  }

  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center gap-3">
          <Button asChild variant="secondary">
            <a href={`/templates/${template.kind}`}>
              <ArrowLeft size={16} />
              返回模板示例
            </a>
          </Button>
          <Badge variant="outline">P1 · 新建页面向导</Badge>
        </div>

        <Card className="gap-0 overflow-hidden">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-3">
              <template.icon className="text-primary" size={20} />
              <div>
                <CardTitle>{template.title}</CardTitle>
                <CardDescription>{template.summary}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-5 py-6">
            <label className="grid gap-2 text-sm">
              <span className="font-medium">页面标题</span>
              <Input
                onChange={(event) => setTitle(event.target.value)}
                placeholder="请输入页面标题"
                value={title}
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="font-medium">Document ID</span>
              <Input
                onChange={(event) => setDocumentId(event.target.value)}
                placeholder="请输入稳定的 documentId"
                value={documentId}
              />
              <span className="text-xs text-muted-foreground">
                建议使用英文小写、下划线或短横线，例如 `document_user_list`。
              </span>
            </label>
            <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm">
              <div className="mb-2 font-medium">将要创建的内容</div>
              <ul className="m-0 pl-5 text-muted-foreground">
                <li>模板类型：{template.title}</li>
                <li>页面标题：{title || '未填写'}</li>
                <li>Document ID：{normalizedId || '未填写'}</li>
              </ul>
            </div>
            {error ? (
              <p className="m-0 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </CardContent>
          <CardFooter className="justify-end gap-2 border-t border-border">
            <Button asChild variant="secondary">
              <a href="/templates">取消</a>
            </Button>
            <Button
              disabled={!title.trim() || !normalizedId || submitting}
              onClick={() => void handleCreate()}
            >
              <Sparkles size={16} />
              {submitting ? '创建中...' : '创建并进入编辑器'}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </main>
  )
}
