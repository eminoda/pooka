import type {
  DocumentTransaction,
  PageDocument,
  TransactionResult,
  TransactionSuccess,
} from '@pooka/protocol'
import { applyDocumentTransaction } from './transaction'

interface HistoryEntry {
  forward: DocumentTransaction
  inverse: DocumentTransaction
}

export class DocumentHistory {
  private past: HistoryEntry[] = []
  private future: HistoryEntry[] = []

  constructor(private current: PageDocument) {}

  get document(): PageDocument {
    return this.current
  }

  get canUndo(): boolean {
    return this.past.length > 0
  }

  get canRedo(): boolean {
    return this.future.length > 0
  }

  commit(transaction: DocumentTransaction): TransactionResult {
    const normalized = withRevision(transaction, this.current.revision)
    const result = applyDocumentTransaction(this.current, normalized)
    if (!result.ok) return result

    this.current = result.document
    this.past.push({
      forward: normalized,
      inverse: result.inverseTransaction,
    })
    this.future = []
    return result
  }

  undo(): TransactionResult | undefined {
    const entry = this.past.pop()
    if (!entry) return undefined

    const result = applyDocumentTransaction(
      this.current,
      withRevision(entry.inverse, this.current.revision),
    )
    if (!result.ok) {
      this.past.push(entry)
      return result
    }

    this.current = result.document
    this.future.push(entry)
    return result
  }

  redo(): TransactionResult | undefined {
    const entry = this.future.pop()
    if (!entry) return undefined

    const result = applyDocumentTransaction(
      this.current,
      withRevision(entry.forward, this.current.revision),
    )
    if (!result.ok) {
      this.future.push(entry)
      return result
    }

    this.current = result.document
    this.past.push({
      forward: entry.forward,
      inverse: result.inverseTransaction,
    })
    return result
  }
}

function withRevision(
  transaction: DocumentTransaction,
  revision: number,
): DocumentTransaction {
  return {
    ...transaction,
    id: `${transaction.id}:${crypto.randomUUID()}`,
    baseRevision: revision,
    metadata: {
      ...transaction.metadata,
      createdAt: new Date().toISOString(),
    },
  }
}

export function isTransactionSuccess(
  result: TransactionResult,
): result is TransactionSuccess {
  return result.ok
}
