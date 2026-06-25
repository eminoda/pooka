import type {
  FeatureDefinition,
  NodeDefinition,
} from '@pooka/protocol'
import { z } from 'zod'
import { DefinitionRegistry } from './registry'

const pagePropsSchema = z.object({
  title: z.string().min(1),
})

const dataTablePropsSchema = z.object({
  queryId: z.string().min(1),
  rowKey: z.string().min(1),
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
})

const pageChildren = [
  'stack',
  'grid',
  'section',
  'heading',
  'text',
  'button',
  'data-table',
  'form',
  'dialog',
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
  allowedParents: ['page', 'section', 'grid', 'dialog', 'form'],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({ gap: 'md' }),
}

export const gridDefinition: NodeDefinition = {
  type: 'grid',
  version: 1,
  propsSchema: gridPropsSchema,
  allowedParents: ['page', 'section', 'stack', 'dialog', 'form'],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({ columns: 2, gap: 'md' }),
}

export const sectionDefinition: NodeDefinition = {
  type: 'section',
  version: 1,
  propsSchema: sectionPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'dialog'],
  allowedChildren: pageChildren,
  supportedFeatures: [],
  rendererSlots: [{ name: 'content', multiple: true }],
  createDefaultProps: () => ({}),
}

export const headingDefinition: NodeDefinition = {
  type: 'heading',
  version: 1,
  propsSchema: headingPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ text: 'Heading', level: 2 }),
}

export const textDefinition: NodeDefinition = {
  type: 'text',
  version: 1,
  propsSchema: textPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ text: '', tone: 'default' }),
}

export const buttonDefinition: NodeDefinition = {
  type: 'button',
  version: 1,
  propsSchema: buttonPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog', 'form'],
  allowedChildren: [],
  supportedFeatures: [],
  rendererSlots: [],
  createDefaultProps: () => ({ label: 'Button', tone: 'primary' }),
}

export const formDefinition: NodeDefinition = {
  type: 'form',
  version: 1,
  propsSchema: formPropsSchema,
  allowedParents: ['page', 'stack', 'grid', 'section', 'dialog'],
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
  allowedParents: ['page', 'stack', 'grid', 'section'],
  allowedChildren: ['form', 'stack', 'grid', 'heading', 'text', 'button'],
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
    'table.rowActions',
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

export const tableRowActionsDefinition: FeatureDefinition = {
  type: 'table.rowActions',
  version: 1,
  targets: ['data-table'],
  configSchema: rowActionsConfigSchema,
  conflicts: [],
  requiredFeatures: [],
}

export function createBuiltinNodeRegistry() {
  const registry = new DefinitionRegistry<NodeDefinition>()
  registry.register(pageDefinition)
  registry.register(stackDefinition)
  registry.register(gridDefinition)
  registry.register(sectionDefinition)
  registry.register(headingDefinition)
  registry.register(textDefinition)
  registry.register(buttonDefinition)
  registry.register(formDefinition)
  registry.register(fieldDefinition)
  registry.register(dialogDefinition)
  registry.register(dataTableDefinition)
  registry.register(tableColumnDefinition)
  return registry
}

export function createBuiltinFeatureRegistry() {
  const registry = new DefinitionRegistry<FeatureDefinition>()
  registry.register(tablePaginationDefinition)
  registry.register(tableSortingDefinition)
  registry.register(tableFilterDefinition)
  registry.register(tableRowActionsDefinition)
  return registry
}
