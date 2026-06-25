import { createCrudDocument } from '@pooka/document-core'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PageRenderer } from './index'

describe('PageRenderer', () => {
  it('renders the CRUD document and runtime-backed controls', () => {
    const html = renderToStaticMarkup(
      <PageRenderer document={createCrudDocument()} />,
    )
    expect(html).toContain('用户管理')
    expect(html).toContain('搜索用户')
    expect(html).toContain('新增用户')
  })
})
