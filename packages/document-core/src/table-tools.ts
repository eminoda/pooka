import type {
  ASTNode,
  PageDocument,
  TableColumnNodeProps,
  TransactionResult,
} from '@pooka/protocol'
import { applyDocumentTransaction } from './transaction'

interface AddTableColumnInput {
  tableId: string
  column: TableColumnNodeProps & { id: string }
}

interface RemoveTableColumnInput {
  columnId: string
}

export function addTableColumn(
  document: PageDocument,
  input: AddTableColumnInput,
): TransactionResult {
  const node: ASTNode = {
    id: input.column.id,
    type: 'table-column',
    version: 1,
    props: {
      field: input.column.field,
      title: input.column.title,
      valueType: input.column.valueType,
    },
  }

  return applyDocumentTransaction(document, {
    id: crypto.randomUUID(),
    baseRevision: document.revision,
    operations: [{
      op: 'node.add',
      parentId: input.tableId,
      node,
    }],
    metadata: {
      source: 'user',
      reason: 'Add table column',
      createdAt: new Date().toISOString(),
    },
  })
}

export function removeTableColumn(
  document: PageDocument,
  input: RemoveTableColumnInput,
): TransactionResult {
  return applyDocumentTransaction(document, {
    id: crypto.randomUUID(),
    baseRevision: document.revision,
    operations: [{
      op: 'node.remove',
      nodeId: input.columnId,
    }],
    metadata: {
      source: 'user',
      reason: 'Remove table column',
      createdAt: new Date().toISOString(),
    },
  })
}
