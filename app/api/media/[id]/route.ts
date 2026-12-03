import { NextRequest, NextResponse } from 'next/server'
import { fetchFile } from '@/lib/telegram'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const fileId = decodeURIComponent(params.id)
    const { stream, mimeType, size } = await fetchFile(fileId)
    const headers = new Headers()
    headers.set('Content-Type', mimeType)
    headers.set('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable')
    if (size) headers.set('Content-Length', String(size))
    return new NextResponse(stream, { status: 200, headers })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Not found'
    return NextResponse.json({ error: message }, { status: 404 })
  }
}