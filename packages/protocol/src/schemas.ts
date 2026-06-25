import { z } from 'zod'

export const featureInstanceSchema = z.object({
  type: z.string().min(1),
  version: z.number().int().positive(),
  config: z.record(z.unknown()),
})

export const valueExpressionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('literal'), value: z.unknown() }),
  z.object({ kind: z.literal('state'), path: z.array(z.string()) }),
  z.object({ kind: z.literal('event'), path: z.array(z.string()) }),
  z.object({
    kind: z.literal('query'),
    queryId: z.string(),
    path: z.array(z.string()).optional(),
  }),
  z.object({ kind: z.literal('context'), key: z.string() }),
])

export const astNodeSchema: z.ZodTypeAny = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    type: z.string().min(1),
    version: z.number().int().positive(),
    props: z.record(z.unknown()),
    features: z.array(featureInstanceSchema).optional(),
    children: z.array(astNodeSchema).optional(),
  }),
)

export const pageDocumentSchema = z.object({
  documentId: z.string().min(1),
  schemaVersion: z.string().min(1),
  revision: z.number().int().nonnegative(),
  root: astNodeSchema,
  dataSources: z.array(
    z.object({
      id: z.string().min(1),
      type: z.literal('http'),
      config: z.object({ baseUrl: z.string() }),
    }),
  ),
  queries: z.array(
    z.object({
      id: z.string().min(1),
      dataSourceId: z.string().min(1),
      method: z.literal('GET'),
      path: z.string().min(1),
      params: z.record(z.unknown()).optional(),
    }),
  ),
  bindings: z.array(
    z.object({
      id: z.string().min(1),
      target: z.object({
        nodeId: z.string().min(1),
        prop: z.string().min(1),
      }),
      source: valueExpressionSchema,
    }),
  ),
  actions: z.array(
    z.object({
      id: z.string().min(1),
      type: z.string().min(1),
      version: z.number().int().positive(),
      input: z.record(z.unknown()).optional(),
      onSuccess: z.array(z.string()).optional(),
      onError: z.array(z.string()).optional(),
    }),
  ),
  eventBindings: z.array(
    z.object({
      id: z.string().min(1),
      sourceNodeId: z.string().min(1),
      event: z.string().min(1),
      actions: z.array(z.string().min(1)),
    }),
  ),
  metadata: z.object({
    title: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
})
