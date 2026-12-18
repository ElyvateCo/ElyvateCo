import { NextRequest, NextResponse } from 'next/server'
import { getPlatformAdmin } from '@/lib/platformAdmin'
import { listBlocked, unblockIp, blockIp } from '@/lib/ipBlock'
import { getIP } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'
const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

export async function GET() {
  if (!(await getPlatformAdmin())) return notFound()
  const blocked = await listBlocked()
  return NextResponse.json({ blocked })
}

// Unblock one IP (or block one manually).
export async function DELETE(req: NextRequest) {
  if (!(await getPlatformAdmin())) return notFound()
  const ip = req.nextUrl.searchParams.get('ip')
  if (!ip) return NextResponse.json({ error: 'Missing ip' }, { status: 400 })
  await unblockIp(ip)
  return NextResponse.json({ ok: true })
}

export async function POST(req: NextRequest) {
  if (!(await getPlatformAdmin())) return notFound()
  const body = await req.json().catch(() => ({}))
  const ip = typeof body.ip === 'string' ? body.ip.trim() : ''
  if (!ip) return NextResponse.json({ error: 'Missing ip' }, { status: 400 })
  const minutes = Number(body.minutes) || 15
  await blockIp(ip, typeof body.reason === 'string' ? body.reason : 'manual block', minutes)
  return NextResponse.json({ ok: true })
}
