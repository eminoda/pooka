import { describe, expect, it } from 'vitest'
import {
  createCreateDocument,
  createDetailDocument,
  createEditDocument,
  createListDocument,
} from './page-templates'

describe('page templates', () => {
  it('creates a standard list document', () => {
    const document = createListDocument({ title: 'Orders' })
    expect(document.root.props.title).toBe('Orders')
    expect(document.queries).toHaveLength(1)
    expect(document.bindings[0]?.target.nodeId).toBe('table_list')
  })

  it('creates detail, create, and edit documents', () => {
    const detail = createDetailDocument({ title: 'Order Detail' })
    const create = createCreateDocument({ title: 'Create Order' })
    const edit = createEditDocument({ title: 'Edit Order' })

    expect(detail.root.children?.some((node) => node.type === 'grid')).toBe(true)
    expect(create.eventBindings[0]?.event).toBe('form.submit')
    expect(edit.actions.some((action) => action.type === 'feedback.toast')).toBe(true)
  })
})
