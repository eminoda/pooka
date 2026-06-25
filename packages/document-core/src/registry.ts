import type {
  FeatureDefinition,
  NodeDefinition,
} from '@pooka/protocol'

export class DefinitionRegistry<T extends { type: string; version: number }> {
  private readonly definitions = new Map<string, Map<number, T>>()

  register(definition: T): void {
    const versions = this.definitions.get(definition.type) ?? new Map<number, T>()
    if (versions.has(definition.version)) {
      throw new Error(
        `Definition already registered: ${definition.type}@${definition.version}`,
      )
    }
    versions.set(definition.version, definition)
    this.definitions.set(definition.type, versions)
  }

  resolve(type: string, version?: number): T | undefined {
    const versions = this.definitions.get(type)
    if (!versions) return undefined
    if (version !== undefined) return versions.get(version)

    const latest = Math.max(...versions.keys())
    return versions.get(latest)
  }

  list(): T[] {
    return [...this.definitions.values()].flatMap((versions) => [
      ...versions.values(),
    ])
  }
}

export type NodeDefinitionRegistry = DefinitionRegistry<NodeDefinition>
export type FeatureDefinitionRegistry = DefinitionRegistry<FeatureDefinition>
