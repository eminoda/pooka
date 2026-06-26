import type { CapabilityDecision, PageDocument } from '@pooka/protocol'

export interface CapabilityContext {
  capability: string
  document?: PageDocument
  targetNodeId?: string
}

export type CapabilityEvaluator = (
  context: CapabilityContext,
) => CapabilityDecision

export class CapabilityRegistry {
  private evaluators = new Map<string, CapabilityEvaluator>()

  register(capability: string, evaluator: CapabilityEvaluator): void {
    if (this.evaluators.has(capability)) {
      throw new Error(`Capability already registered: ${capability}`)
    }
    this.evaluators.set(capability, evaluator)
  }

  evaluate(context: CapabilityContext): CapabilityDecision {
    const evaluator = this.evaluators.get(context.capability)
    return evaluator?.(context) ?? {
      allowed: false,
      reason: `Capability not registered: ${context.capability}`,
    }
  }
}

export function createBuiltinCapabilityRegistry() {
  const registry = new CapabilityRegistry()
  const allow = () => ({ allowed: true })
  for (const capability of [
    'page.create',
    'page.template.create',
    'page.update',
    'node.add',
    'node.update',
    'node.remove',
    'node.move',
    'table.column.add',
    'table.column.update',
    'table.column.remove',
    'table.feature.manage',
    'action.add',
    'action.update',
    'query.add',
    'query.update',
    'binding.add',
    'binding.update',
    'eventBinding.add',
    'eventBinding.update',
    'form.field.add',
    'form.field.update',
    'form.field.remove',
    'runtime.dialog.control',
    'context.read',
  ]) {
    registry.register(capability, allow)
  }
  return registry
}
