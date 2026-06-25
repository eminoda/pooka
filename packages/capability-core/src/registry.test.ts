import { describe, expect, it } from 'vitest'
import { createBuiltinCapabilityRegistry } from './registry'

describe('CapabilityRegistry', () => {
  it('denies unknown capabilities', () => {
    expect(
      createBuiltinCapabilityRegistry().evaluate({
        capability: 'plugin.install',
      }).allowed,
    ).toBe(false)
  })

  it('allows registered MVP capabilities', () => {
    expect(
      createBuiltinCapabilityRegistry().evaluate({
        capability: 'table.column.add',
      }).allowed,
    ).toBe(true)
  })
})
