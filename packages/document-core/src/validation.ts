import {
  pageDocumentSchema,
  type ASTNode,
  type Diagnostic,
  type PageDocument,
} from '@pooka/protocol'
import { collectNodeIds } from './tree'
import {
  createBuiltinFeatureRegistry,
  createBuiltinNodeRegistry,
} from './builtin-definitions'
import type { DefinitionRegistry } from './registry'
import type { FeatureDefinition, NodeDefinition } from '@pooka/protocol'

interface ValidationRegistries {
  nodes?: DefinitionRegistry<NodeDefinition>
  features?: DefinitionRegistry<FeatureDefinition>
}

export function validateDocument(
  document: PageDocument,
  registries: ValidationRegistries = {},
): Diagnostic[] {
  const diagnostics: Diagnostic[] = []
  const nodeRegistry = registries.nodes ?? createBuiltinNodeRegistry()
  const featureRegistry = registries.features ?? createBuiltinFeatureRegistry()
  const parsed = pageDocumentSchema.safeParse(document)

  if (!parsed.success) {
    diagnostics.push(
      ...parsed.error.issues.map((issue) => ({
        code: 'DOCUMENT_SCHEMA_INVALID',
        severity: 'error' as const,
        message: issue.message,
        path: issue.path.map(String),
      })),
    )
    return diagnostics
  }

  const ids = collectNodeIds(document.root)
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index)
  for (const id of new Set(duplicateIds)) {
    diagnostics.push({
      code: 'DOCUMENT_DUPLICATE_NODE_ID',
      severity: 'error',
      message: `Duplicate node id: ${id}`,
      nodeId: id,
    })
  }

  validateNode(
    document.root,
    undefined,
    diagnostics,
    nodeRegistry,
    featureRegistry,
  )
  return diagnostics
}

function validateNode(
  node: ASTNode,
  parent: ASTNode | undefined,
  diagnostics: Diagnostic[],
  nodeRegistry: DefinitionRegistry<NodeDefinition>,
  featureRegistry: DefinitionRegistry<FeatureDefinition>,
): void {
  const definition = nodeRegistry.resolve(node.type, node.version)
  if (!definition) {
    diagnostics.push({
      code: 'DOCUMENT_NODE_DEFINITION_NOT_FOUND',
      severity: 'error',
      message: `Node definition not found: ${node.type}@${node.version}`,
      nodeId: node.id,
    })
    return
  }

  const propsResult = definition.propsSchema.safeParse(node.props)
  if (!propsResult.success) {
    diagnostics.push(
      ...(propsResult.error?.issues ?? []).map((issue) => ({
        code: 'DOCUMENT_NODE_PROPS_INVALID',
        severity: 'error' as const,
        message: issue.message,
        nodeId: node.id,
        path: issue.path.map(String),
      })),
    )
  }

  if (
    parent &&
    definition.allowedParents !== '*' &&
    !definition.allowedParents.includes(parent.type)
  ) {
    diagnostics.push({
      code: 'DOCUMENT_NODE_PARENT_NOT_ALLOWED',
      severity: 'error',
      message: `${node.type} cannot be a child of ${parent.type}`,
      nodeId: node.id,
    })
  }

  for (const child of node.children ?? []) {
    if (
      definition.allowedChildren !== '*' &&
      !definition.allowedChildren.includes(child.type)
    ) {
      diagnostics.push({
        code: 'DOCUMENT_NODE_CHILD_NOT_ALLOWED',
        severity: 'error',
        message: `${child.type} cannot be a child of ${node.type}`,
        nodeId: child.id,
      })
    }
  }

  const featureTypes = new Set<string>()
  for (const feature of node.features ?? []) {
    if (featureTypes.has(feature.type)) {
      diagnostics.push({
        code: 'DOCUMENT_DUPLICATE_FEATURE',
        severity: 'error',
        message: `Duplicate feature: ${feature.type}`,
        nodeId: node.id,
      })
      continue
    }
    featureTypes.add(feature.type)

    const featureDefinition = featureRegistry.resolve(
      feature.type,
      feature.version,
    )
    if (!featureDefinition) {
      diagnostics.push({
        code: 'DOCUMENT_FEATURE_DEFINITION_NOT_FOUND',
        severity: 'error',
        message: `Feature definition not found: ${feature.type}@${feature.version}`,
        nodeId: node.id,
      })
      continue
    }

    if (
      !definition.supportedFeatures.includes(feature.type) ||
      !featureDefinition.targets.includes(node.type)
    ) {
      diagnostics.push({
        code: 'DOCUMENT_FEATURE_TARGET_INVALID',
        severity: 'error',
        message: `${feature.type} cannot be used on ${node.type}`,
        nodeId: node.id,
      })
    }

    const configResult = featureDefinition.configSchema.safeParse(feature.config)
    if (!configResult.success) {
      diagnostics.push(
        ...(configResult.error?.issues ?? []).map((issue) => ({
          code: 'DOCUMENT_FEATURE_CONFIG_INVALID',
          severity: 'error' as const,
          message: issue.message,
          nodeId: node.id,
          path: issue.path.map(String),
        })),
      )
    }

    for (const conflict of featureDefinition.conflicts) {
      if (featureTypes.has(conflict) || node.features?.some((item) => item.type === conflict)) {
        diagnostics.push({
          code: 'DOCUMENT_FEATURE_CONFLICT',
          severity: 'error',
          message: `${feature.type} conflicts with ${conflict}`,
          nodeId: node.id,
        })
      }
    }

    for (const required of featureDefinition.requiredFeatures) {
      if (!node.features?.some((item) => item.type === required)) {
        diagnostics.push({
          code: 'DOCUMENT_FEATURE_DEPENDENCY_MISSING',
          severity: 'error',
          message: `${feature.type} requires ${required}`,
          nodeId: node.id,
        })
      }
    }
  }

  if (node.type === 'table-column' && parent?.type !== 'data-table') {
    diagnostics.push({
      code: 'DOCUMENT_INVALID_COLUMN_PARENT',
      severity: 'error',
      message: 'table-column must be a direct child of data-table',
      nodeId: node.id,
    })
  }

  if (node.type === 'data-table') {
    const fields = (node.children ?? [])
      .filter((child) => child.type === 'table-column')
      .map((child) => child.props.field)
      .filter((field): field is string => typeof field === 'string')

    for (const field of new Set(fields.filter((value, index) => fields.indexOf(value) !== index))) {
      diagnostics.push({
        code: 'DOCUMENT_DUPLICATE_COLUMN_FIELD',
        severity: 'error',
        message: `Duplicate table column field: ${field}`,
        nodeId: node.id,
      })
    }
  }

  for (const child of node.children ?? []) {
    validateNode(child, node, diagnostics, nodeRegistry, featureRegistry)
  }
}
