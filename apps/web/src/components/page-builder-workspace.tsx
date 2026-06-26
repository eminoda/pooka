'use client'

import {
  createCreateDocument,
  createCrudDocument,
  createDetailDocument,
  createEditDocument,
  createListDocument,
} from '@pooka/document-core'
import type { PageDocument } from '@pooka/protocol'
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
import {
  ArrowLeft,
  FilePlus2,
  LayoutTemplate,
  ListTree,
  PencilLine,
  Rows3,
  SquarePen,
  Sparkles,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { EditorShell } from './editor-shell'

type TemplateKind = 'list' | 'detail' | 'create' | 'edit'
type WorkspaceStep = 'center' | 'wizard' | 'editor'

interface TemplateDescriptor {
  kind: TemplateKind
  title: string
  summary: string
  icon: typeof ListTree
  badges: string[]
  defaults: {
    title: string
    documentId: string
  }
}

const templates: TemplateDescriptor[] = [
  {
    kind: 'list',
    title: 'List 页面',
    summary: '适合后台主列表页，包含查询、筛选、排序、分页和行操作。',
    icon: Rows3,
    badges: ['table', 'query', 'rowActions'],
    defaults: {
      title: '用户列表',
      documentId: 'document_users_list',
    },
  },
  {
    kind: 'detail',
    title: 'Detail 页面',
    summary: '适合展示单条记录详情，按信息分组进行阅读和审阅。',
    icon: LayoutTemplate,
    badges: ['summary', 'section', 'readOnly'],
    defaults: {
      title: '用户详情',
      documentId: 'document_user_detail',
    },
  },
  {
    kind: 'create',
    title: 'Create 页面',
    summary: '适合新增实体，内置主表单、提交反馈和基础表单状态。',
    icon: FilePlus2,
    badges: ['form', 'submit', 'toast'],
    defaults: {
      title: '新建用户',
      documentId: 'document_user_create',
    },
  },
  {
    kind: 'edit',
    title: 'Edit 页面',
    summary: '适合编辑实体，内置编辑表单和上下文侧信息区域。',
    icon: SquarePen,
    badges: ['form', 'edit', 'context'],
    defaults: {
      title: '编辑用户',
      documentId: 'document_user_edit',
    },
  },
]

export function PageBuilderWorkspace() {
  const [step, setStep] = useState<WorkspaceStep>('center')
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateKind | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftDocumentId, setDraftDocumentId] = useState('')
  const [document, setDocument] = useState<PageDocument | null>(null)

  const currentTemplate = useMemo(
    () => templates.find((item) => item.kind === selectedTemplate) ?? null,
    [selectedTemplate],
  )

  function beginTemplate(kind: TemplateKind) {
    const template = templates.find((item) => item.kind === kind)
    if (!template) return
    setSelectedTemplate(kind)
    setDraftTitle(template.defaults.title)
    setDraftDocumentId(template.defaults.documentId)
    setStep('wizard')
  }

  function buildDocument(kind: TemplateKind, title: string, documentId: string) {
    switch (kind) {
      case 'list':
        return createListDocument({ title, documentId })
      case 'detail':
        return createDetailDocument({ title, documentId })
      case 'create':
        return createCreateDocument({ title, documentId })
      case 'edit':
        return createEditDocument({ title, documentId })
    }
  }

  function handleCreatePage() {
    if (!currentTemplate) return
    const title = draftTitle.trim()
    const documentId = normalizeDocumentId(draftDocumentId)
    if (!title || !documentId) return
    const nextDocument = buildDocument(currentTemplate.kind, title, documentId)
    setDocument(nextDocument)
    setStep('editor')
  }

  if (step === 'editor' && document) {
    return (
      <div className="relative">
        <div className="fixed left-4 top-4 z-50 flex gap-2">
          <Button
            onClick={() => {
              setStep('center')
              setDocument(null)
            }}
            variant="secondary"
          >
            <ArrowLeft size={16} />
            返回模板中心
          </Button>
          <Button
            onClick={() => {
              if (!selectedTemplate) return
              setStep('wizard')
            }}
            variant="secondary"
          >
            <PencilLine size={16} />
            返回向导
          </Button>
        </div>
        <EditorShell initialDocument={document} />
      </div>
    )
  }

  if (step === 'wizard' && currentTemplate) {
    return (
      <main className="min-h-screen p-6 md:p-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex items-center gap-3">
            <Button
              onClick={() => setStep('center')}
              variant="secondary"
            >
              <ArrowLeft size={16} />
              返回模板中心
            </Button>
            <Badge variant="outline">P1 · 新建页面向导</Badge>
          </div>

          <Card className="gap-0 overflow-hidden">
            <CardHeader className="border-b border-border">
              <div className="flex items-center gap-3">
                <currentTemplate.icon className="text-primary" size={20} />
                <div>
                  <CardTitle>{currentTemplate.title}</CardTitle>
                  <CardDescription>{currentTemplate.summary}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-5 py-6">
              <label className="grid gap-2 text-sm">
                <span className="font-medium">页面标题</span>
                <Input
                  onChange={(event) => setDraftTitle(event.target.value)}
                  placeholder="请输入页面标题"
                  value={draftTitle}
                />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="font-medium">Document ID</span>
                <Input
                  onChange={(event) => setDraftDocumentId(event.target.value)}
                  placeholder="请输入稳定的 documentId"
                  value={draftDocumentId}
                />
                <span className="text-xs text-muted-foreground">
                  建议使用英文小写、下划线或短横线，例如 `document_user_list`。
                </span>
              </label>
              <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm">
                <div className="mb-2 font-medium">将要创建的内容</div>
                <ul className="m-0 pl-5 text-muted-foreground">
                  <li>模板类型：{currentTemplate.title}</li>
                  <li>页面标题：{draftTitle || '未填写'}</li>
                  <li>Document ID：{normalizeDocumentId(draftDocumentId) || '未填写'}</li>
                </ul>
              </div>
            </CardContent>
            <CardFooter className="justify-end gap-2 border-t border-border">
              <Button
                onClick={() => setStep('center')}
                variant="secondary"
              >
                取消
              </Button>
              <Button
                disabled={!draftTitle.trim() || !normalizeDocumentId(draftDocumentId)}
                onClick={handleCreatePage}
              >
                <Sparkles size={16} />
                创建并进入编辑器
              </Button>
            </CardFooter>
          </Card>
        </div>
      </main>
    )
  }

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
            先选页面类型，再通过向导生成 PageDocument，最后直接进入 Editor / Preview / Inspector 工作区。
          </p>
        </header>

        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {templates.map((template) => (
            <Card className="gap-0 overflow-hidden" key={template.kind}>
              <CardHeader className="border-b border-border">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <template.icon className="text-primary" size={20} />
                    <div>
                      <CardTitle>{template.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {template.summary}
                      </CardDescription>
                    </div>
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
                <span className="text-xs text-muted-foreground">
                  标准骨架模板
                </span>
                <Button onClick={() => beginTemplate(template.kind)}>
                  使用模板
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
              <Button
                onClick={() => {
                  setSelectedTemplate('list')
                  setDocument(createCrudDocument())
                  setStep('editor')
                }}
                variant="secondary"
              >
                打开 CRUD 演示
              </Button>
            </CardFooter>
          </Card>
        </section>
      </div>
    </main>
  )
}

function normalizeDocumentId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
}
