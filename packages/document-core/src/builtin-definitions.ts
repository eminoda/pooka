import type {
  FeatureDefinition,
  NodeDefinition,
} from '@pooka/protocol'
import { z } from 'zod'
import { DefinitionRegistry } from './registry'

const pagePropsSchema = z.object({
  title: z.string().min(1),
})

const toolbarActionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  actionId: z.string().min(1),
  group: z.enum(['primary', 'batch', 'view', 'query']).default('primary'),
  tone: z.enum(['default', 'primary', 'secondary', 'destructive']).optional(),
  requireSelection: z.boolean().optional(),
})

const dataTablePropsSchema = z.object({
  queryId: z.string().min(1),
  rowKey: z.string().min(1),
  toolbarActions: z.array(toolbarActionSchema).optional(),
})

const tableColumnPropsSchema = z.object({
  field: z.string().min(1),
  title: z.string().min(1),
  valueType: z.enum(['text', 'number', 'boolean', 'date', 'datetime']),
})

const gapSchema = z.enum(['sm', 'md', 'lg'])

const stackPropsSchema = z.object({
  gap: gapSchema.default('md'),
})

const gridPropsSchema = z.object({
  columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  gap: gapSchema.default('md'),
})

const sectionPropsSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
})

const statisticPropsSchema = z.object({
  title: z.string().min(1),
  value: z.string().min(1),
  description: z.string().optional(),
  trend: z.enum(['up', 'down', 'neutral']).default('neutral'),
})

const descriptionsPropsSchema = z.object({
  title: z.string().optional(),
  columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
  items: z.array(
    z.object({
      key: z.string().min(1),
      label: z.string().min(1),
      value: z.string(),
    }),
  ).default([]),
})

const treeItemSchema: z.ZodTypeAny = z.lazy(() =>
  z.object({
    key: z.string().min(1),
    title: z.string().min(1),
    children: z.array(treeItemSchema).optional(),
  }),
)

const treePropsSchema = z.object({
  title: z.string().optional(),
  items: z.array(treeItemSchema).default([]),
})

const treeTablePropsSchema = z.object({
  title: z.string().optional(),
  items: z.array(treeItemSchema).default([]),
})

const cardPropsSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
})

const headingPropsSchema = z.object({
  text: z.string().min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
})

const textPropsSchema = z.object({
  text: z.string(),
  tone: z.enum(['default', 'muted']).default('default'),
})

const buttonPropsSchema = z.object({
  label: z.string().min(1),
  tone: z.enum(['primary', 'secondary', 'destructive']).default('primary'),
  actionId: z.string().optional(),
})

const formPropsSchema = z.object({
  submitLabel: z.string().min(1).default('提交'),
  submitActionId: z.string().optional(),
})

const fieldPropsSchema = z.object({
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
    'date-range',
    'upload',
    'code-editor',
    'cascader',
  ]),
  required: z.boolean().default(false),
  placeholder: z.string().optional(),
  options: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .optional(),
})

const dialogPropsSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  triggerLabel: z.string().min(1),
  triggerMode: z.enum(['inline', 'external', 'none']).default('inline').optional(),
  hideTrigger: z.boolean().optional(),
})

const drawerPropsSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  triggerLabel: z.string().min(1),
  side: z.enum(['left', 'right']).default('right'),
})

const tabsPropsSchema = z.object({
  defaultValue: z.string().min(1),
})

const tabPanelPropsSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
})

const pageChildren = [
  'stack',
  'grid',
  'section',
  'card',
  'statistic',
  'descriptions',
  'heading',
  'text',
  'button',
  'data-table',
  'form',
  'dialog',
  'drawer',
  'tabs',
  'tree',
  'tree-table',
]

const paginationConfigSchema = z.object({
  mode: z.enum(['client', 'server']).default('client'),
  defaultPageSize: z.number().int().positive().max(100).default(10),
  pageSizeOptions: z
    .array(z.number().int().positive().max(100))
    .min(1)
    .default([10, 20, 50]),
})

const sortingConfigSchema = z.object({
  mode: z.enum(['client', 'server']).default('client'),
})

const filterConfigSchema = z.object({
  mode: z.enum(['client', 'server']).default('client'),
  placeholder: z.string().default('搜索...'),
})

const rowActionsConfigSchema = z.object({
  actions: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        tone: z.enum(['default', 'destructive']).default('default'),
      }),
    )
    .min(1),
})

const advancedSearchConfigSchema = z.object({
  fields: z
    .array(
      z.object({
        id: z.string().min(1),
        field: z.string().min(1),
        label: z.string().min(1),
        valueType: z.enum([
          'text',
          'number',
          'select',
          'boolean',
          'date',
          'datetime',
        ]),
        placeholder: z.string().optional(),
        options: z
          .array(z.object({ label: z.string(), value: z.string() }))
          .optional(),
      }),
    )
    .min(1),
})

const batchActionsConfigSchema = z.object({
  actions: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        tone: z.enum(['default', 'destructive']).default('default'),
        requireSelection: z.boolean().default(true),
      }),
    )
    .min(1),
})

export const pageDefinition: NodeDefinition = {
  type: 'page',
  version: 1,
  propsSchema: pagePropsSchema,
  allowedParents: [],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({ title: 'Untitled page' }),
}

export const stackDefinition: NodeDefinition = {
  type: 'stack',
  version: 1,
  propsSchema: stackPropsSchema,
  allowedParents: ['page', 'section', 'grid', 'dialog', 'form', 'card', 'drawer', 'tab-panel'],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({ gap: 'md' }),
}

export const gridDefinition: NodeDefinition = {
  type: 'grid',
  version: 1,
  propsSchema: gridPropsSchema,
  allowedParents: ['page', 'section', 'stack', 'dialog', 'form', 'card', 'drawer', 'tab-panel'],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({ columns: 2, gap: 'md' }),
}

export const sectionDefinition: NodeDefinition = {
  type: 'section',
  version: 1,
  propsSchema: sectionPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'dialog', 'card', 'drawer', 'tab-panel'],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({}),
}

export const cardDefinition: NodeDefinition = {
  type: 'card',
  version: 1,
  propsSchema: cardPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog', 'drawer', 'tab-panel'],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({}),
}

export const statisticDefinition: NodeDefinition = {
  type: 'statistic',
  version: 1,
  propsSchema: statisticPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'card', 'dialog', 'drawer', 'tab-panel'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({
    title: 'Metric',
    value: '0',
    trend: 'neutral',
  }),
}

export const descriptionsDefinition: NodeDefinition = {
  type: 'descriptions',
  version: 1,
  propsSchema: descriptionsPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'card', 'dialog', 'drawer', 'tab-panel'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({
    columns: 2,
    items: [],
  }),
}

export const treeDefinition: NodeDefinition = {
  type: 'tree',
  version: 1,
  propsSchema: treePropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'card', 'dialog', 'drawer', 'tab-panel'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ title: 'Tree', items: [] }),
}

export const treeTableDefinition: NodeDefinition = {
  type: 'tree-table',
  version: 1,
  propsSchema: treeTablePropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'card', 'dialog', 'drawer', 'tab-panel'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ title: 'Tree Table', items: [] }),
}

export const headingDefinition: NodeDefinition = {
  type: 'heading',
  version: 1,
  propsSchema: headingPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog', 'card', 'drawer', 'tab-panel'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ text: 'Heading', level: 2 }),
}

export const textDefinition: NodeDefinition = {
  type: 'text',
  version: 1,
  propsSchema: textPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog', 'card', 'drawer', 'tab-panel'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ text: '', tone: 'default' }),
}

export const buttonDefinition: NodeDefinition = {
  type: 'button',
  version: 1,
  propsSchema: buttonPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog', 'form', 'card', 'drawer', 'tab-panel'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ label: 'Button', tone: 'primary' }),
}

export const formDefinition: NodeDefinition = {
  type: 'form',
  version: 1,
  propsSchema: formPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog', 'card', 'drawer', 'tab-panel'],
  allowedChildren: ['field', 'stack', 'grid', 'button'],
  supportedFeatures: [],
  rendererSlots: [
    { name: 'fields', multiple: true },
    { name: 'actions', multiple: true },
  ],
  createDefaultProps: () => ({ submitLabel: '提交' }),
}

export const fieldDefinition: NodeDefinition = {
  type: 'field',
  version: 1,
  propsSchema: fieldPropsSchema,
  allowedParents: ['form', 'stack', 'grid'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({
    name: '',
    label: 'Field',
    valueType: 'text',
    required: false,
  }),
}

export const dialogDefinition: NodeDefinition = {
  type: 'dialog',
  version: 1,
  propsSchema: dialogPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'card', 'drawer', 'tab-panel'],
  allowedChildren: ['form', 'stack', 'grid', 'heading', 'text', 'button', 'card', 'statistic', 'descriptions', 'tabs'],
  supportedFeatures: [],
  rendererSlots: [
    { name: 'trigger', multiple: false },
    { name: 'content', multiple: true },
  ],
  createDefaultProps: () => ({
    title: 'Dialog',
    triggerLabel: '打开',
  }),
}

export const drawerDefinition: NodeDefinition = {
  type: 'drawer',
  version: 1,
  propsSchema: drawerPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'card', 'tab-panel'],
  allowedChildren: ['form', 'stack', 'grid', 'heading', 'text', 'button', 'card', 'statistic', 'descriptions', 'tabs'],
  supportedFeatures: [],
  rendererSlots: [
    { name: 'trigger', multiple: false },
    { name: 'content', multiple: true },
  ],
  createDefaultProps: () => ({
    title: 'Drawer',
    triggerLabel: 'Open',
    side: 'right',
  }),
}

export const tabsDefinition: NodeDefinition = {
  type: 'tabs',
  version: 1,
  propsSchema: tabsPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'card', 'dialog', 'drawer'],
  allowedChildren: ['tab-panel'],
  supportedFeatures: [],
  rendererSlots: [{ name: 'panels', multiple: true }],
  createDefaultProps: () => ({
    defaultValue: 'tab-1',
  }),
}

export const tabPanelDefinition: NodeDefinition = {
  type: 'tab-panel',
  version: 1,
  propsSchema: tabPanelPropsSchema,
  allowedParents: ['tabs'],
  allowedChildren: ['stack', 'grid', 'section', 'heading', 'text', 'button', 'card', 'statistic', 'descriptions', 'data-table', 'form', 'dialog', 'drawer'],
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({
    value: 'tab-1',
    label: 'Tab 1',
  }),
}

export const dataTableDefinition: NodeDefinition = {
  type: 'data-table',
  version: 1,
  propsSchema: dataTablePropsSchema,
  allowedParents: ['page', 'section', 'stack', 'grid'],
  allowedChildren: ['table-column'],
  supportedFeatures: [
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
  ],
  rendererSlots: [
    { name: 'toolbar.start', multiple: true },
    { name: 'toolbar.end', multiple: true },
    { name: 'content', multiple: false },
    { name: 'footer', multiple: true },
  ],
  createDefaultProps: () => ({ queryId: '', rowKey: 'id' }),
}

export const tableColumnDefinition: NodeDefinition = {
  type: 'table-column',
  version: 1,
  propsSchema: tableColumnPropsSchema,
  allowedParents: ['data-table'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({
    field: '',
    title: 'Column',
    valueType: 'text',
  }),
}

export const tablePaginationDefinition: FeatureDefinition = {
  type: 'table.pagination',
  version: 1,
  targets: ['data-table'],
  configSchema: paginationConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

export const tableSortingDefinition: FeatureDefinition = {
  type: 'table.sorting',
  version: 1,
  targets: ['data-table'],
  configSchema: sortingConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

export const tableFilterDefinition: FeatureDefinition = {
  type: 'table.filter',
  version: 1,
  targets: ['data-table'],
  configSchema: filterConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

export const tableAdvancedSearchDefinition: FeatureDefinition = {
  type: 'table.advancedSearch',
  version: 1,
  targets: ['data-table'],
  configSchema: advancedSearchConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

const selectionConfigSchema = z.object({
  mode: z.enum(['single', 'multiple']).default('multiple'),
})

export const tableSelectionDefinition: FeatureDefinition = {
  type: 'table.selection',
  version: 1,
  targets: ['data-table'],
  configSchema: selectionConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

const columnVisibilityConfigSchema = z.object({
  defaultHidden: z.array(z.string().min(1)).default([]),
  defaultOrder: z.array(z.string().min(1)).optional(),
  allowReorder: z.boolean().default(true),
  widthMode: z.enum(['auto', 'fixed']).default('auto'),
})

export const tableColumnVisibilityDefinition: FeatureDefinition = {
  type: 'table.columnVisibility',
  version: 1,
  targets: ['data-table'],
  configSchema: columnVisibilityConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

export const tableBatchActionsDefinition: FeatureDefinition = {
  type: 'table.batchActions',
  version: 1,
  targets: ['data-table'],
  configSchema: batchActionsConfigSchema,
  conflicts: [],
  requiredFeatures: ['table.selection'],
}

export const tableRowActionsDefinition: FeatureDefinition = {
  type: 'table.rowActions',
  version: 1,
  targets: ['data-table'],
  configSchema: rowActionsConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

const inlineEditConfigSchema = z.object({
  enabled: z.boolean().default(true),
  editableFields: z.array(z.string().min(1)).optional(),
})

export const tableInlineEditDefinition: FeatureDefinition = {
  type: 'table.inlineEdit',
  version: 1,
  targets: ['data-table'],
  configSchema: inlineEditConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

const expandableRowConfigSchema = z.object({
  enabled: z.boolean().default(true),
})

export const tableExpandableRowDefinition: FeatureDefinition = {
  type: 'table.expandableRow',
  version: 1,
  targets: ['data-table'],
  configSchema: expandableRowConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

const savedViewConfigSchema = z.object({
  storage: z.enum(['local']).default('local'),
})

export const tableSavedViewDefinition: FeatureDefinition = {
  type: 'table.savedView',
  version: 1,
  targets: ['data-table'],
  configSchema: savedViewConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

const permissionBoundaryConfigSchema = z.object({
  hidden: z.boolean().default(false),
  disabled: z.boolean().default(false),
  reason: z.string().optional(),
})

export const permissionBoundaryDefinition: FeatureDefinition = {
  type: 'permission.boundary',
  version: 1,
  targets: ['*'],
  configSchema: permissionBoundaryConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

export function createBuiltinNodeRegistry() {
  const registry = new DefinitionRegistry<NodeDefinition>()
  registry.register(pageDefinition)
  registry.register(stackDefinition)
  registry.register(gridDefinition)
  registry.register(sectionDefinition)
  registry.register(cardDefinition)
  registry.register(statisticDefinition)
  registry.register(descriptionsDefinition)
  registry.register(treeDefinition)
  registry.register(treeTableDefinition)
  registry.register(headingDefinition)
  registry.register(textDefinition)
  registry.register(buttonDefinition)
  registry.register(formDefinition)
  registry.register(fieldDefinition)
  registry.register(dialogDefinition)
  registry.register(drawerDefinition)
  registry.register(tabsDefinition)
  registry.register(tabPanelDefinition)
  registry.register(dataTableDefinition)
  registry.register(tableColumnDefinition)
  return registry
}

export function createBuiltinFeatureRegistry() {
  const registry = new DefinitionRegistry<FeatureDefinition>()
  registry.register(tablePaginationDefinition)
  registry.register(tableSortingDefinition)
  registry.register(tableFilterDefinition)
  registry.register(tableAdvancedSearchDefinition)
  registry.register(tableSelectionDefinition)
  registry.register(tableColumnVisibilityDefinition)
  registry.register(tableBatchActionsDefinition)
  registry.register(tableRowActionsDefinition)
  registry.register(tableInlineEditDefinition)
  registry.register(tableExpandableRowDefinition)
  registry.register(tableSavedViewDefinition)
  registry.register(permissionBoundaryDefinition)
  return registry
}
