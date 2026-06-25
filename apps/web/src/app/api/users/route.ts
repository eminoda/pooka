import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

interface UserRecord {
  id: string
  name: string
  email: string
  active: boolean
}

const users: UserRecord[] = [
  {
    id: '1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    active: true,
  },
  {
    id: '2',
    name: '林徽因',
    email: 'lin@example.com',
    active: true,
  },
  {
    id: '3',
    name: 'Grace Hopper',
    email: 'grace@example.com',
    active: true,
  },
]

export async function GET() {
  return NextResponse.json(users)
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<UserRecord>
  if (!body.name || !body.email) {
    return NextResponse.json(
      {
        error: {
          code: 'USER_INPUT_INVALID',
          message: 'name and email are required',
        },
      },
      { status: 400 },
    )
  }

  const user: UserRecord = {
    id: crypto.randomUUID(),
    name: body.name,
    email: body.email,
    active: body.active ?? false,
  }
  users.push(user)
  return NextResponse.json(user, { status: 201 })
}
