import type { ASTNode } from '@pooka/protocol'

export interface NodeLocation {
  node: ASTNode
  parent?: ASTNode
  index: number
}

export function findNode(root: ASTNode, nodeId: string): NodeLocation | undefined {
  if (root.id === nodeId) return { node: root, index: 0 }

  for (const [index, child] of (root.children ?? []).entries()) {
    if (child.id === nodeId) return { node: child, parent: root, index }
    const nested = findNode(child, nodeId)
    if (nested) return nested
  }

  return undefined
}

export function cloneNode(node: ASTNode): ASTNode {
  return structuredClone(node)
}

export function collectNodeIds(root: ASTNode): string[] {
  return [
    root.id,
    ...(root.children ?? []).flatMap((child) => collectNodeIds(child)),
  ]
}
