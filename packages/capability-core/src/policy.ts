import type {
  CapabilityDecision,
  PageDocument,
  ToolKind,
} from '@pooka/protocol'

export interface PolicyContext {
  toolName: string
  toolKind: ToolKind
  document?: PageDocument
}

export type PolicyEvaluator = (context: PolicyContext) => CapabilityDecision

export class PolicyRegistry {
  private evaluators: PolicyEvaluator[] = []

  register(evaluator: PolicyEvaluator): void {
    this.evaluators.push(evaluator)
  }

  evaluate(context: PolicyContext): CapabilityDecision {
    for (const evaluator of this.evaluators) {
      const decision = evaluator(context)
      if (!decision.allowed) return decision
    }
    return { allowed: true }
  }
}

export function createBuiltinPolicyRegistry(): PolicyRegistry {
  const registry = new PolicyRegistry()
  registry.register(({ toolKind }) =>
    toolKind === 'admin'
      ? {
          allowed: false,
          reason: 'Admin tools are disabled by the MVP policy',
        }
      : { allowed: true },
  )
  return registry
}
