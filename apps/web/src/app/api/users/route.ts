import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

interface UserRecord {
  id: string
  name: string
  email: string
  active: boolean
  status: 'active' | 'draft' | 'inactive'
}

const users: UserRecord[] = [
  {
    id: '1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    active: true,
    status: 'active',
  },
  {
    id: '2',
    name: 'Lin Huiyin',
    email: 'lin@example.com',
    active: true,
    status: 'active',
  },
  {
    id: '3',
    name: 'Grace Hopper',
    email: 'grace@example.com',
    active: true,
    status: 'active',
  },
  {
    id: '4',
    name: 'Donald Knuth',
    email: 'knuth@example.com',
    active: false,
    status: 'draft',
  },
  {
    id: '5',
    name: 'Barbara Liskov',
    email: 'liskov@example.com',
    active: false,
    status: 'inactive',
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') ?? '').trim().toLowerCase()
  const name = (searchParams.get('name') ?? '').trim().toLowerCase()
  const email = (searchParams.get('email') ?? '').trim().toLowerCase()
  const active = searchParams.get('active')
  const status = (searchParams.get('status') ?? '').trim().toLowerCase()
  const sortBy = searchParams.get('sortBy') ?? 'name'
  const sortDir = searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc'
  const page = Math.max(Number(searchParams.get('page') ?? 1), 1)
  const pageSize = Math.max(Number(searchParams.get('pageSize') ?? 10), 1)

  let items = users.filter((user) => {
    const matchesQ =
      !q ||
      user.name.toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q) ||
      user.status.toLowerCase().includes(q)
    const matchesName = !name || user.name.toLowerCase().includes(name)
    const matchesEmail = !email || user.email.toLowerCase().includes(email)
    const matchesActive =
      active === null || active === ''
        ? true
        : String(user.active) === active
    const matchesStatus = !status || user.status.toLowerCase() === status

    return matchesQ && matchesName && matchesEmail && matchesActive && matchesStatus
  })

  items = [...items].sort((left, right) => {
    const leftValue = String(left[sortBy as keyof UserRecord] ?? '')
    const rightValue = String(right[sortBy as keyof UserRecord] ?? '')
    if (leftValue === rightValue) return 0
    const result = leftValue.localeCompare(rightValue)
    return sortDir === 'desc' ? -result : result
  })

  const total = items.length
  const start = (page - 1) * pageSize
  const pagedItems = items.slice(start, start + pageSize)

  return NextResponse.json({
    items: pagedItems,
    total,
    page,
    pageSize,
  })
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
    status: body.status ?? (body.active ? 'active' : 'draft'),
  }
  users.push(user)
  return NextResponse.json(user, { status: 201 })
}
