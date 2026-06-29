import {
  createCreateDocument,
  createCrudDocument,
  createDetailDocument,
  createEditDocument,
  createListDocument,
  findNode,
} from '@pooka/document-core'
import {
  astNodeSchema,
  type ASTNode,
  type BindingDefinition,
  type DocumentResourceCollection,
  type DocumentResourceItem,
  type DocumentTransaction,
  type EventBinding,
  type FeatureInstance,
  type PageDocument,
  type QueryDefinition,
  type RuntimeActionDefinition,
  valueExpressionSchema,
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

function resourceTransaction(
  document: PageDocument,
  collection: DocumentResourceCollection,
  operation: 'add',
  item: DocumentResourceItem,
  reason: string,
): { kind: 'document.transaction'; transaction: DocumentTransaction }
function resourceTransaction(
  document: PageDocument,
  collection: DocumentResourceCollection,
  operation: 'update',
  item: {
    id: string
    changes: Record<string, unknown>
    unset?: string[]
  },
  reason: string,
): { kind: 'document.transaction'; transaction: DocumentTransaction }
function resourceTransaction(
  document: PageDocument,
  collection: DocumentResourceCollection,
  operation: 'add' | 'update',
  item:
    | DocumentResourceItem
    | { id: string; changes: Record<string, unknown>; unset?: string[] },
  reason: string,
): { kind: 'document.transaction'; transaction: DocumentTransaction } {
  if (operation === 'add') {
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        { op: 'resource.add', collection, item: item as DocumentResourceItem },
        reason,
      ),
    }
  }
  const updateItem = item as {
    id: string
    changes: Record<string, unknown>
    unset?: string[]
  }
  return {
    kind: 'document.transaction',
    transaction: transaction(
      document,
      {
        op: 'resource.update',
        collection,
        id: updateItem.id,
        changes: updateItem.changes,
        ...(updateItem.unset?.length ? { unset: updateItem.unset } : {}),
      },
      reason,
    ),
  }
}

const templateSchema = z.object({
  title: z.string().min(1),
})

const nodeAddSchema = z.object({
  parentId: z.string().min(1),
  index: z.number().int().nonnegative().optional(),
  node: astNodeSchema,
})

const nodeUpdateSchema = z.object({
  nodeId: z.string().min(1),
  changes: z.record(z.unknown()),
  unset: z.array(z.string().min(1)).optional(),
})

const actionUpdateSchema = z.object({
  actionId: z.string().min(1),
  changes: z.record(z.unknown()),
  unset: z.array(z.string().min(1)).optional(),
})

const queryUpdateSchema = z.object({
  queryId: z.string().min(1),
  changes: z.record(z.unknown()),
  unset: z.array(z.string().min(1)).optional(),
})

const bindingUpdateSchema = z.object({
  bindingId: z.string().min(1),
  changes: z.record(z.unknown()),
  unset: z.array(z.string().min(1)).optional(),
})

const eventBindingUpdateSchema = z.object({
  eventBindingId: z.string().min(1),
  changes: z.record(z.unknown()),
  unset: z.array(z.string().min(1)).optional(),
})

const pageCreateCrud: RegisteredTool<z.infer<typeof templateSchema>> = {
  name: 'page.createCrud',
  version: 1,
  kind: 'design',
  description: 'Create a standard CRUD page document',
  inputSchema: templateSchema,
  requiredCapabilities: ['page.create'],
  requiresConfirmation: true,
  execute(input) {
    const document = createCrudDocument()
    document.root.props.title = input.title
    document.metadata.title = input.title
    return { kind: 'document.replace', document }
  },
}

function pageTemplateTool(
  name: 'page.createList' | 'page.createDetail' | 'page.createCreate' | 'page.createEdit',
  factory: (input: z.infer<typeof templateSchema>) => PageDocument,
  description: string,
): RegisteredTool<z.infer<typeof templateSchema>> {
  return {
    name,
    version: 1,
    kind: 'design',
    description,
    inputSchema: templateSchema,
    requiredCapabilities: ['page.template.create'],
    requiresConfirmation: true,
    execute(input) {
      return {
        kind: 'document.replace',
        document: factory(input),
      }
    },
  }
}

const pageCreateList = pageTemplateTool(
  'page.createList',
  createListDocument,
  'Create a standard list page document',
)

const pageCreateDetail = pageTemplateTool(
  'page.createDetail',
  createDetailDocument,
  'Create a standard detail page document',
)

const pageCreateCreate = pageTemplateTool(
  'page.createCreate',
  createCreateDocument,
  'Create a standard create page document',
)

const pageCreateEdit = pageTemplateTool(
  'page.createEdit',
  createEditDocument,
  'Create a standard edit page document',
)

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

const nodeAdd: RegisteredTool<z.infer<typeof nodeAddSchema>> = {
  name: 'node.add',
  version: 1,
  kind: 'design',
  description: 'Add a node to the document tree',
  inputSchema: nodeAddSchema,
  requiredCapabilities: ['node.add'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'node.add',
          parentId: input.parentId,
          ...(input.index !== undefined ? { index: input.index } : {}),
          node: input.node,
        },
        'Add node',
      ),
    }
  },
}

const nodeUpdate: RegisteredTool<z.infer<typeof nodeUpdateSchema>> = {
  name: 'node.update',
  version: 1,
  kind: 'design',
  description: 'Update node props',
  inputSchema: nodeUpdateSchema,
  requiredCapabilities: ['node.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'node.props.update',
          nodeId: input.nodeId,
          changes: input.changes,
          ...(input.unset?.length ? { unset: input.unset } : {}),
        },
        'Update node props',
      ),
    }
  },
}

const nodeRemove: RegisteredTool<{ nodeId: string }> = {
  name: 'node.remove',
  version: 1,
  kind: 'design',
  description: 'Remove a node from the document tree',
  inputSchema: z.object({ nodeId: z.string().min(1) }),
  requiredCapabilities: ['node.remove'],
  requiresConfirmation: true,
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        { op: 'node.remove', nodeId: input.nodeId },
        'Remove node',
      ),
    }
  },
}

const nodeMove: RegisteredTool<{
  nodeId: string
  parentId: string
  index: number
}> = {
  name: 'node.move',
  version: 1,
  kind: 'design',
  description: 'Move a node within the document tree',
  inputSchema: z.object({
    nodeId: z.string().min(1),
    parentId: z.string().min(1),
    index: z.number().int().nonnegative(),
  }),
  requiredCapabilities: ['node.move'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return {
      kind: 'document.transaction',
      transaction: transaction(
        document,
        {
          op: 'node.move',
          nodeId: input.nodeId,
          parentId: input.parentId,
          index: input.index,
        },
        'Move node',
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
    return nodeAdd.execute({
      parentId: input.tableId,
      node,
    }, context)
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
    return nodeUpdate.execute({
      nodeId: input.columnId,
      changes: input.changes,
    }, context)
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
    return nodeRemove.execute({ nodeId: input.columnId }, context)
  },
}

const featureManageSchema = z.object({
  nodeId: z.string().min(1),
  featureType: z.enum([
    'table.pagination',
    'table.sorting',
    'table.filter',
    'table.advancedSearch',
    'table.selection',
    'table.columnVisibility',
    'table.batchActions',
    'table.rowActions',
    'table.inlineEdit',
    'table.expandableRow',
    'table.savedView',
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

const tableConfigureFeature: RegisteredTool<z.infer<typeof featureManageSchema>> = {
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
    const node: ASTNode = {
      id: input.id,
      type: 'field',
      version: 1,
      props: {
        name: input.name,
        label: input.label,
        valueType: input.valueType,
        required: input.required,
      },
    }
    return nodeAdd.execute({
      parentId: input.formId,
      node,
    }, context)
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
    return nodeUpdate.execute({
      nodeId: input.fieldId,
      changes: input.changes,
    }, context)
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
    return nodeRemove.execute({ nodeId: input.fieldId }, context)
  },
}

const runtimeActionSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  version: z.number().int().positive(),
  input: z.record(z.unknown()).optional(),
  onSuccess: z.array(z.string().min(1)).optional(),
  onError: z.array(z.string().min(1)).optional(),
})

const actionAdd: RegisteredTool<{ action: z.infer<typeof runtimeActionSchema> }> = {
  name: 'action.add',
  version: 1,
  kind: 'design',
  description: 'Add a runtime action definition',
  inputSchema: z.object({ action: runtimeActionSchema }),
  requiredCapabilities: ['action.add'],
  execute(input, context) {
    const document = requireDocument(context.document)
    const action: RuntimeActionDefinition = {
      id: input.action.id,
      type: input.action.type,
      version: input.action.version,
      ...(input.action.input !== undefined ? { input: input.action.input } : {}),
      ...(input.action.onSuccess !== undefined ? { onSuccess: input.action.onSuccess } : {}),
      ...(input.action.onError !== undefined ? { onError: input.action.onError } : {}),
    }
    return resourceTransaction(document, 'actions', 'add', action, 'Add action')
  },
}

const actionUpdate: RegisteredTool<z.infer<typeof actionUpdateSchema>> = {
  name: 'action.update',
  version: 1,
  kind: 'design',
  description: 'Update a runtime action definition',
  inputSchema: actionUpdateSchema,
  requiredCapabilities: ['action.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return resourceTransaction(
      document,
      'actions',
      'update',
      {
        id: input.actionId,
        changes: input.changes,
        ...(input.unset?.length ? { unset: input.unset } : {}),
      },
      'Update action',
    )
  },
}

const querySchema = z.object({
  id: z.string().min(1),
  dataSourceId: z.string().min(1),
  method: z.literal('GET'),
  path: z.string().min(1),
  params: z.record(z.unknown()).optional(),
})

const queryAdd: RegisteredTool<{ query: z.infer<typeof querySchema> }> = {
  name: 'query.add',
  version: 1,
  kind: 'design',
  description: 'Add a query definition',
  inputSchema: z.object({ query: querySchema }),
  requiredCapabilities: ['query.add'],
  execute(input, context) {
    const document = requireDocument(context.document)
    const query: QueryDefinition = {
      id: input.query.id,
      dataSourceId: input.query.dataSourceId,
      method: input.query.method,
      path: input.query.path,
      ...(input.query.params !== undefined ? { params: input.query.params } : {}),
    }
    return resourceTransaction(document, 'queries', 'add', query, 'Add query')
  },
}

const queryUpdate: RegisteredTool<z.infer<typeof queryUpdateSchema>> = {
  name: 'query.update',
  version: 1,
  kind: 'design',
  description: 'Update a query definition',
  inputSchema: queryUpdateSchema,
  requiredCapabilities: ['query.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return resourceTransaction(
      document,
      'queries',
      'update',
      {
        id: input.queryId,
        changes: input.changes,
        ...(input.unset?.length ? { unset: input.unset } : {}),
      },
      'Update query',
    )
  },
}

const bindingSchema = z.object({
  id: z.string().min(1),
  target: z.object({
    nodeId: z.string().min(1),
    prop: z.string().min(1),
  }),
  source: valueExpressionSchema,
})

const bindingAdd: RegisteredTool<{ binding: z.infer<typeof bindingSchema> }> = {
  name: 'binding.add',
  version: 1,
  kind: 'design',
  description: 'Add a binding definition',
  inputSchema: z.object({ binding: bindingSchema }),
  requiredCapabilities: ['binding.add'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return resourceTransaction(
      document,
      'bindings',
      'add',
      input.binding as BindingDefinition,
      'Add binding',
    )
  },
}

const bindingUpdate: RegisteredTool<z.infer<typeof bindingUpdateSchema>> = {
  name: 'binding.update',
  version: 1,
  kind: 'design',
  description: 'Update a binding definition',
  inputSchema: bindingUpdateSchema,
  requiredCapabilities: ['binding.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return resourceTransaction(
      document,
      'bindings',
      'update',
      {
        id: input.bindingId,
        changes: input.changes,
        ...(input.unset?.length ? { unset: input.unset } : {}),
      },
      'Update binding',
    )
  },
}

const eventBindingSchema = z.object({
  id: z.string().min(1),
  sourceNodeId: z.string().min(1),
  event: z.string().min(1),
  actions: z.array(z.string().min(1)),
})

const eventBindingAdd: RegisteredTool<{ eventBinding: z.infer<typeof eventBindingSchema> }> = {
  name: 'eventBinding.add',
  version: 1,
  kind: 'design',
  description: 'Add an event binding definition',
  inputSchema: z.object({ eventBinding: eventBindingSchema }),
  requiredCapabilities: ['eventBinding.add'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return resourceTransaction(
      document,
      'eventBindings',
      'add',
      input.eventBinding,
      'Add event binding',
    )
  },
}

const eventBindingUpdate: RegisteredTool<z.infer<typeof eventBindingUpdateSchema>> = {
  name: 'eventBinding.update',
  version: 1,
  kind: 'design',
  description: 'Update an event binding definition',
  inputSchema: eventBindingUpdateSchema,
  requiredCapabilities: ['eventBinding.update'],
  execute(input, context) {
    const document = requireDocument(context.document)
    return resourceTransaction(
      document,
      'eventBindings',
      'update',
      {
        id: input.eventBindingId,
        changes: input.changes,
        ...(input.unset?.length ? { unset: input.unset } : {}),
      },
      'Update event binding',
    )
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
    pageCreateList,
    pageCreateDetail,
    pageCreateCreate,
    pageCreateEdit,
    pageUpdateTitle,
    nodeAdd,
    nodeUpdate,
    nodeRemove,
    nodeMove,
    tableAddColumn,
    tableUpdateColumn,
    tableRemoveColumn,
    tableEnableFeature,
    tableConfigureFeature,
    tableDisableFeature,
    formAddField,
    formUpdateField,
    formRemoveField,
    actionAdd,
    actionUpdate,
    queryAdd,
    queryUpdate,
    bindingAdd,
    bindingUpdate,
    eventBindingAdd,
    eventBindingUpdate,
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
