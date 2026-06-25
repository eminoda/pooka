import { createCrudDocument, findNode } from '@pooka/document-core'
import type {
  ASTNode,
  DocumentTransaction,
  FeatureInstance,
  PageDocument,
} from '@pooka/protocol'
import { z } from 'zod'
import type { RegisteredTool } from './gateway'
import { ToolRegistry } from './gateway'

function transaction(
  document: PageDocument,
  operation: DocumentTransaction['operations'][number],
  reason: string,
): DocumentTransaction {
  return {
    id: crypto.randomUUID(),
    baseRevision: document.revision,
    operations: [operation],
    metadata: {
      source: 'ai',
      createdAt: new Date().toISOString(),
      reason,
    },
  }
}

const pageCreateCrud: RegisteredTool<{
  title: string
}> = {
  name: 'page.createCrud',
  version: 1,
  kind: 'design',
  description: 'Create a standard CRUD page document',
  inputSchema: z.object({ title: z.string().min(1).default('用户管理') }),
  requiredCapabilities: ['page.create'],
  requiresConfirmation: true,
  execute(input) {
    const document = createCrudDocument()
    document.root.props.title = input.title
    document.metadata.title = input.title
    return { kind: 'document.replace', document }
  },
}

const pageUpdateTitle: RegisteredTool<{ title: string }> = {
  name: 'page.updateTitle',
  version: 1,
  kind: 'design',
  description: 'Update the page title',
  inputSchema: z.object({ title: z.string().min(1) }),
  requiredCapabilities: ['page.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'node.props.update',
          nodeId: document.root.id,
          changes: { title: input.title },
        },
        'Update page title',
      ),
    }
  },
}

const tableAddColumn: RegisteredTool<{
  tableId: string
  id: string
  field: string
  title: string
  valueType: 'text' | 'number' | 'boolean' | 'date' | 'datetime'
}> = {
  name: 'table.addColumn',
  version: 1,
  kind: 'design',
  description: 'Add a column to a data table',
  inputSchema: z.object({
    tableId: z.string().min(1),
    id: z.string().min(1),
    field: z.string().min(1),
    title: z.string().min(1),
    valueType: z.enum(['text', 'number', 'boolean', 'date', 'datetime']),
  }),
  requiredCapabilities: ['table.column.add'],
  execute(input, context) {
    const document = requireDocument(context.document)
    const node: ASTNode = {
      id: input.id,
      type: 'table-column',
      version: 1,
      props: {
        field: input.field,
        title: input.title,
        valueType: input.valueType,
      },
    }
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        { op: 'node.add', parentId: input.tableId, node },
        'Add table column',
      ),
    }
  },
}

const tableUpdateColumn: RegisteredTool<{
  columnId: string
  changes: Record<string, unknown>
}> = {
  name: 'table.updateColumn',
  version: 1,
  kind: 'design',
  description: 'Update a table column',
  inputSchema: z.object({
    columnId: z.string().min(1),
    changes: z.record(z.unknown()),
  }),
  requiredCapabilities: ['table.column.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'node.props.update',
          nodeId: input.columnId,
          changes: input.changes,
        },
        'Update table column',
      ),
    }
  },
}

const tableRemoveColumn: RegisteredTool<{ columnId: string }> = {
  name: 'table.removeColumn',
  version: 1,
  kind: 'design',
  description: 'Remove a table column',
  inputSchema: z.object({ columnId: z.string().min(1) }),
  requiredCapabilities: ['table.column.remove'],
  requiresConfirmation: true,
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        { op: 'node.remove', nodeId: input.columnId },
        'Remove table column',
      ),
    }
  },
}

const featureManageSchema = z.object({
  nodeId: z.string().min(1),
  featureType: z.enum([
    'table.pagination',
    'table.sorting',
    'table.filter',
    'table.rowActions',
  ]),
  config: z.record(z.unknown()).default({}),
})

const tableEnableFeature: RegisteredTool<z.infer<typeof featureManageSchema>> = {
  name: 'table.enableFeature',
  version: 1,
  kind: 'design',
  description: 'Enable a table feature',
  inputSchema: featureManageSchema,
  requiredCapabilities: ['table.feature.manage'],
  execute(input, context) {
    const document = requireDocument(context.document)
    const feature: FeatureInstance = {
      type: input.featureType,
      version: 1,
      config: input.config,
    }
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        { op: 'feature.add', nodeId: input.nodeId, feature },
        'Enable table feature',
      ),
    }
  },
}

const tableConfigureFeature: RegisteredTool<
  z.infer<typeof featureManageSchema>
> = {
  ...tableEnableFeature,
  name: 'table.configureFeature',
  description: 'Configure a table feature',
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'feature.update',
          nodeId: input.nodeId,
          featureType: input.featureType,
          config: input.config,
        },
        'Configure table feature',
      ),
    }
  },
}

const tableDisableFeature: RegisteredTool<{
  nodeId: string
  featureType: string
}> = {
  name: 'table.disableFeature',
  version: 1,
  kind: 'design',
  description: 'Disable a table feature',
  inputSchema: z.object({
    nodeId: z.string().min(1),
    featureType: z.string().min(1),
  }),
  requiredCapabilities: ['table.feature.manage'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'feature.remove',
          nodeId: input.nodeId,
          featureType: input.featureType,
        },
        'Disable table feature',
      ),
    }
  },
}

const formAddField: RegisteredTool<{
  formId: string
  id: string
  name: string
  label: string
  valueType: string
  required: boolean
}> = {
  name: 'form.addField',
  version: 1,
  kind: 'design',
  description: 'Add a field to a form',
  inputSchema: z.object({
    formId: z.string().min(1),
    id: z.string().min(1),
    name: z.string().min(1),
    label: z.string().min(1),
    valueType: z.enum([
      'text',
      'textarea',
      'number',
      'select',
      'boolean',
      'date',
      'datetime',
    ]),
    required: z.boolean().default(false),
  }),
  requiredCapabilities: ['form.field.add'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'node.add',
          parentId: input.formId,
          node: {
            id: input.id,
            type: 'field',
            version: 1,
            props: {
              name: input.name,
              label: input.label,
              valueType: input.valueType,
              required: input.required,
            },
          },
        },
        'Add form field',
      ),
    }
  },
}

const formUpdateField: RegisteredTool<{
  fieldId: string
  changes: Record<string, unknown>
}> = {
  name: 'form.updateField',
  version: 1,
  kind: 'design',
  description: 'Update a form field',
  inputSchema: z.object({
    fieldId: z.string().min(1),
    changes: z.record(z.unknown()),
  }),
  requiredCapabilities: ['form.field.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'node.props.update',
          nodeId: input.fieldId,
          changes: input.changes,
        },
        'Update form field',
      ),
    }
  },
}

const formRemoveField: RegisteredTool<{ fieldId: string }> = {
  name: 'form.removeField',
  version: 1,
  kind: 'design',
  description: 'Remove a field from a form',
  inputSchema: z.object({ fieldId: z.string().min(1) }),
  requiredCapabilities: ['form.field.remove'],
  requiresConfirmation: true,
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        { op: 'node.remove', nodeId: input.fieldId },
        'Remove form field',
      ),
    }
  },
}

function dialogTool(
  name: 'dialog.open' | 'dialog.close',
  actionType: 'runtime.dialog.open' | 'runtime.dialog.close',
): RegisteredTool<{ dialogId: string }> {
  return {
    name,
    version: 1,
    kind: 'runtime',
    description: `${name === 'dialog.open' ? 'Open' : 'Close'} a dialog`,
    inputSchema: z.object({ dialogId: z.string().min(1) }),
    requiredCapabilities: ['runtime.dialog.control'],
    execute(input) {
      return {
        kind: 'runtime.action',
        action: {
          id: crypto.randomUUID(),
          type: actionType,
          version: 1,
          input: { dialogId: input.dialogId },
        },
      }
    },
  }
}

const dialogOpen = dialogTool('dialog.open', 'runtime.dialog.open')
const dialogClose = dialogTool('dialog.close', 'runtime.dialog.close')

const pageDescribe: RegisteredTool<Record<string, never>> = {
  name: 'page.describe',
  version: 1,
  kind: 'query',
  description: 'Describe the active page',
  inputSchema: z.object({}),
  requiredCapabilities: ['context.read'],
  execute(_input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'query.result',
      data: {
        documentId: document.documentId,
        revision: document.revision,
        title: document.root.props.title,
        nodeCount: countNodes(document.root),
      },
    }
  },
}

const nodeDescribe: RegisteredTool<{ nodeId: string }> = {
  name: 'node.describe',
  version: 1,
  kind: 'query',
  description: 'Describe a node',
  inputSchema: z.object({ nodeId: z.string().min(1) }),
  requiredCapabilities: ['context.read'],
  execute(input, context) {
    const document = requireDocument(context.document)
    const node = findNode(document.root, input.nodeId)?.node
    return { kind: 'query.result', data: node ?? null }
  },
}

export function createBuiltinToolRegistry() {
  const registry = new ToolRegistry()
  for (const tool of [
    pageCreateCrud,
    pageUpdateTitle,
    tableAddColumn,
    tableUpdateColumn,
    tableRemoveColumn,
    tableEnableFeature,
    tableConfigureFeature,
    tableDisableFeature,
    formAddField,
    formUpdateField,
    formRemoveField,
    dialogOpen,
    dialogClose,
    pageDescribe,
    nodeDescribe,
  ]) {
    registry.register(tool)
  }
  return registry
}

function requireDocument(document?: PageDocument): PageDocument {
  if (!document) throw new Error('Active document is required')
  return document
}

function countNodes(node: ASTNode): number {
  return 1 + (node.children ?? []).reduce((sum, child) => sum + countNodes(child), 0)
}
