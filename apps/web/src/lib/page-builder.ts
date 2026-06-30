import {
  createCreateDocument,
  createCrudDocument,
  createDetailDocument,
  createEditDocument,
  createListDocument,
} from '@pooka/document-core'
import type { PageDocument } from '@pooka/protocol'
import {
  FilePlus2,
  LayoutTemplate,
  Rows3,
  SquarePen,
  type LucideIcon,
} from 'lucide-react'

export type TemplateKind = 'list' | 'detail' | 'create' | 'edit'

export interface TemplateDescriptor {
  kind: TemplateKind
  title: string
  summary: string
  icon: LucideIcon
  badges: string[]
  defaults: {
    title: string
    documentId: string
  }
}

export const templates: TemplateDescriptor[] = [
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

export function getTemplate(kind: string): TemplateDescriptor | undefined {
  return templates.find((item) => item.kind === kind)
}

export function normalizeDocumentId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
}

export function buildDocumentFromTemplate(
  kind: TemplateKind,
  title: string,
  documentId: string,
): PageDocument {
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

export function buildSampleDocument(sample?: string): PageDocument {
  if (!sample || sample === 'crud') return createCrudDocument()
  if (sample === 'create') return createCreateDocument({ title: 'Create User' })
  if (sample === 'detail') return createDetailDocument({ title: 'Detail User' })
  if (sample === 'edit') return createEditDocument({ title: 'Edit User' })
  if (sample === 'list') return createListDocument({ title: 'Users List' })
  return createCrudDocument()
}
