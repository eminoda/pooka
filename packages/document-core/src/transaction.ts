import type {
  ASTNode,
  DocumentResourceCollection,
  DocumentResourceItem,
  DocumentTransaction,
  PageDocument,
  PatchOperation,
  TransactionResult,
} from '@pooka/protocol'
import { cloneNode, findNode } from './tree'
import { validateDocument } from './validation'

export function applyDocumentTransaction(
  document: PageDocument,
  transaction: DocumentTransaction,
): TransactionResult {
  if (transaction.baseRevision !== document.revision) {
    return {
      ok: false,
      document,
      transactionId: transaction.id,
      diagnostics: [{
        code: 'DOCUMENT_REVISION_CONFLICT',
        severity: 'error',
        message: `Expected revision ${transaction.baseRevision}, received ${document.revision}`,
      }],
    }
  }

  const nextDocument: PageDocument = structuredClone(document)
  nextDocument.root = cloneNode(document.root)
  const changedNodeIds: string[] = []
  const inverseOperations: PatchOperation[] = []

  for (const operation of transaction.operations) {
    const diagnostic = applyOperation(
      nextDocument,
      operation,
      changedNodeIds,
      inverseOperations,
    )
    if (diagnostic) {
      return {
        ok: false,
        document,
        transactionId: transaction.id,
        diagnostics: [diagnostic],
      }
    }
  }

  nextDocument.revision = document.revision + 1
  nextDocument.metadata = {
    ...nextDocument.metadata,
    title:
      nextDocument.root.type === 'page' &&
      typeof nextDocument.root.props.title === 'string'
        ? nextDocument.root.props.title
        : nextDocument.metadata.title,
    updatedAt: transaction.metadata.createdAt,
  }
  const diagnostics = validateDocument(nextDocument)

  if (diagnostics.some((diagnostic) => diagnostic.severity === 'error')) {
    return {
      ok: false,
      document,
      transactionId: transaction.id,
      diagnostics,
    }
  }

  return {
    ok: true,
    document: nextDocument,
    transactionId: transaction.id,
    previousRevision: document.revision,
    revision: nextDocument.revision,
    changedNodeIds: [...new Set(changedNodeIds)],
    inverseTransaction: {
      id: `${transaction.id}:inverse`,
      baseRevision: nextDocument.revision,
      operations: inverseOperations.reverse(),
      metadata: {
        source: 'system',
        reason: `Undo ${transaction.id}`,
        createdAt: transaction.metadata.createdAt,
      },
    },
    diagnostics,
  }
}

function applyOperation(
  document: PageDocument,
  operation: PatchOperation,
  changedNodeIds: string[],
  inverseOperations: PatchOperation[],
) {
  const root = document.root
  switch (operation.op) {
    case 'node.add': {
      const parent = findNode(root, operation.parentId)?.node
      if (!parent) return missingNode(operation.parentId)
      parent.children ??= []
      const index = operation.index ?? parent.children.length
      parent.children.splice(index, 0, structuredClone(operation.node))
      inverseOperations.push({
        op: 'node.remove',
        nodeId: operation.node.id,
        expectedParentId: parent.id,
      })
      changedNodeIds.push(parent.id, operation.node.id)
      return
    }
    case 'node.remove': {
      const location = findNode(root, operation.nodeId)
      if (!location?.parent) return missingNode(operation.nodeId)
      inverseOperations.push({
        op: 'node.add',
        parentId: location.parent.id,
        index: location.index,
        node: structuredClone(location.node),
      })
      location.parent.children?.splice(location.index, 1)
      changedNodeIds.push(location.parent.id, operation.nodeId)
      return
    }
    case 'node.move': {
      const location = findNode(root, operation.nodeId)
      const target = findNode(root, operation.parentId)?.node
      if (!location?.parent) return missingNode(operation.nodeId)
      if (!target) return missingNode(operation.parentId)
      inverseOperations.push({
        op: 'node.move',
        nodeId: operation.nodeId,
        parentId: location.parent.id,
        index: location.index,
      })
      const [node] = location.parent.children?.splice(location.index, 1) ?? []
      if (!node) return missingNode(operation.nodeId)
      target.children ??= []
      target.children.splice(operation.index, 0, node)
      changedNodeIds.push(location.parent.id, target.id, operation.nodeId)
      return
    }
    case 'node.props.update': {
      const node = findNode(root, operation.nodeId)?.node
      if (!node) return missingNode(operation.nodeId)
      const previousValues: Record<string, unknown> = {}
      const inverseUnset: string[] = []
      for (const key of Object.keys(operation.changes)) {
        if (key in node.props) previousValues[key] = node.props[key]
        else inverseUnset.push(key)
      }
      for (const key of operation.unset ?? []) {
        if (key in node.props) previousValues[key] = node.props[key]
      }
      inverseOperations.push({
        op: 'node.props.update',
        nodeId: node.id,
        changes: previousValues,
        ...(inverseUnset.length > 0 ? { unset: inverseUnset } : {}),
      })
      node.props = { ...node.props, ...operation.changes }
      for (const key of operation.unset ?? []) delete node.props[key]
      changedNodeIds.push(node.id)
      return
    }
    case 'feature.add': {
      const node = findNode(root, operation.nodeId)?.node
      if (!node) return missingNode(operation.nodeId)
      node.features ??= []
      if (node.features.some((feature) => feature.type === operation.feature.type)) {
        return {
          code: 'DOCUMENT_FEATURE_ALREADY_EXISTS',
          severity: 'error' as const,
          message: `Feature already exists: ${operation.feature.type}`,
          nodeId: node.id,
        }
      }
      node.features.push(structuredClone(operation.feature))
      inverseOperations.push({
        op: 'feature.remove',
        nodeId: node.id,
        featureType: operation.feature.type,
      })
      changedNodeIds.push(node.id)
      return
    }
    case 'feature.update': {
      const node = findNode(root, operation.nodeId)?.node
      if (!node) return missingNode(operation.nodeId)
      const feature = node.features?.find(
        (item) => item.type === operation.featureType,
      )
      if (!feature) {
        return {
          code: 'DOCUMENT_FEATURE_NOT_FOUND',
          severity: 'error' as const,
          message: `Feature not found: ${operation.featureType}`,
          nodeId: node.id,
        }
      }
      inverseOperations.push({
        op: 'feature.update',
        nodeId: node.id,
        featureType: feature.type,
        config: structuredClone(feature.config),
        replace: true,
      })
      feature.config = operation.replace
        ? structuredClone(operation.config)
        : { ...feature.config, ...operation.config }
      changedNodeIds.push(node.id)
      return
    }
    case 'feature.remove': {
      const node = findNode(root, operation.nodeId)?.node
      if (!node) return missingNode(operation.nodeId)
      const index = node.features?.findIndex(
        (item) => item.type === operation.featureType,
      ) ?? -1
      if (index < 0) {
        return {
          code: 'DOCUMENT_FEATURE_NOT_FOUND',
          severity: 'error' as const,
          message: `Feature not found: ${operation.featureType}`,
          nodeId: node.id,
        }
      }
      const removedFeature = node.features?.[index]
      if (removedFeature) {
        inverseOperations.push({
          op: 'feature.add',
          nodeId: node.id,
          feature: structuredClone(removedFeature),
        })
      }
      node.features?.splice(index, 1)
      changedNodeIds.push(node.id)
      return
    }
    case 'resource.add': {
      const collection = getResourceCollection(document, operation.collection)
      if (collection.some((item) => item.id === operation.item.id)) {
        return duplicateResource(operation.collection, operation.item.id)
      }
      collection.push(structuredClone(operation.item))
      inverseOperations.push({
        op: 'resource.remove',
        collection: operation.collection,
        id: operation.item.id,
      })
      return
    }
    case 'resource.update': {
      const collection = getResourceCollection(document, operation.collection)
      const item = collection.find((entry) => entry.id === operation.id)
      if (!item) return missingResource(operation.collection, operation.id)

      const previousValues: Record<string, unknown> = {}
      const inverseUnset: string[] = []
      for (const key of Object.keys(operation.changes)) {
        if (key in item) previousValues[key] = item[key as keyof typeof item]
        else inverseUnset.push(key)
      }
      for (const key of operation.unset ?? []) {
        if (key in item) previousValues[key] = item[key as keyof typeof item]
      }
      inverseOperations.push({
        op: 'resource.update',
        collection: operation.collection,
        id: operation.id,
        changes: previousValues,
        ...(inverseUnset.length > 0 ? { unset: inverseUnset } : {}),
      })
      Object.assign(item, operation.changes)
      const mutableItem = item as unknown as Record<string, unknown>
      for (const key of operation.unset ?? []) {
        delete mutableItem[key]
      }
      return
    }
    case 'resource.remove': {
      const collection = getResourceCollection(document, operation.collection)
      const index = collection.findIndex((item) => item.id === operation.id)
      if (index < 0) return missingResource(operation.collection, operation.id)
      const [removed] = collection.splice(index, 1)
      if (removed) {
        inverseOperations.push({
          op: 'resource.add',
          collection: operation.collection,
          item: structuredClone(removed),
        })
      }
      return
    }
  }
}

function getResourceCollection(
  document: PageDocument,
  collection: DocumentResourceCollection,
): DocumentResourceItem[] {
  return document[collection] as DocumentResourceItem[]
}

function missingNode(nodeId: string) {
  return {
    code: 'DOCUMENT_NODE_NOT_FOUND',
    severity: 'error' as const,
    message: `Node not found: ${nodeId}`,
    nodeId,
  }
}

function missingResource(collection: DocumentResourceCollection, id: string) {
  return {
    code: 'DOCUMENT_RESOURCE_NOT_FOUND',
    severity: 'error' as const,
    message: `Resource not found in ${collection}: ${id}`,
  }
}

function duplicateResource(collection: DocumentResourceCollection, id: string) {
  return {
    code: 'DOCUMENT_RESOURCE_ALREADY_EXISTS',
    severity: 'error' as const,
    message: `Resource already exists in ${collection}: ${id}`,
  }
}
