import { describe, expect, it } from 'vitest'
import { createBuiltinPolicyRegistry } from './policy'

describe('PolicyRegistry', () => {
  it('allows product tools and denies admin tools in the MVP', () => {
    const policies = createBuiltinPolicyRegistry()
    expect(
      policies.evaluate({ toolName: 'page.describe', toolKind: 'query' }).allowed,
    ).toBe(true)
    expect(
      policies.evaluate({ toolName: 'system.reset', toolKind: 'admin' }).allowed,
    ).toBe(false)
  })
})
