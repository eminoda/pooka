import { createCrudDocument } from '@pooka/document-core'
import { pageDocumentSchema, type PageDocument } from '@pooka/protocol'
import { FileSystemStorageAdapter } from '@pooka/storage'
import { NextResponse } from 'next/server'
import path from 'node:path'

export const runtime = 'nodejs'

const storage = new FileSystemStorageAdapter(
  path.resolve(process.cwd(), '..', '..', '.data'),
)

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const document = await storage.read<PageDocument>({
    type: 'document',
    id,
  })

  if (!document) {
    if (id === 'document_users') {
      return NextResponse.json(createCrudDocument())
    }
    return NextResponse.json(
      { error: { code: 'DOCUMENT_NOT_FOUND', message: 'Document not found' } },
      { status: 404 },
    )
  }

  const result = pageDocumentSchema.safeParse(document)
  if (!result.success) {
    return NextResponse.json(
      {
        error: {
          code: 'DOCUMENT_STORAGE_INVALID',
          message: 'Stored document failed schema validation',
        },
      },
      { status: 500 },
    )
  }

  return NextResponse.json(document)
}

export async function PUT(request: Request, context: RouteContext) {
  const { id } = await context.params
  const payload: unknown = await request.json()
  const result = pageDocumentSchema.safeParse(payload)

  if (!result.success) {
    return NextResponse.json(
      {
        error: {
          code: 'DOCUMENT_INPUT_INVALID',
          message: 'Document failed schema validation',
          issues: result.error.issues,
        },
      },
      { status: 400 },
    )
  }

  if (result.data.documentId !== id) {
    return NextResponse.json(
      {
        error: {
          code: 'DOCUMENT_ID_MISMATCH',
          message: 'Route id and documentId must match',
        },
      },
      { status: 409 },
    )
  }

  await storage.write({ type: 'document', id }, result.data)
  return NextResponse.json({ ok: true, revision: result.data.revision })
}
