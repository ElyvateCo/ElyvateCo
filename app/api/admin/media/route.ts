import { NextRequest, NextResponse } from 'next/server'
import { getOwnedStore } from '@/lib/ownedStore'
import { isAllowedMediaType, MEDIA_MAX_BYTES, uploadMedia } from '@/lib/media'

// Uploads from the logo studio and the admin panel. The studio runs inside a
// same-origin iframe, so the merchant's session cookie arrives normally.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const contentType = req.headers.get('content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    return NextResponse.json({ error: 'Send the file as multipart/form-data' }, { status: 400 })
  }

  let form: FormData | null = null
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Could not read the upload' }, { status: 400 })
  }

  const file = form.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file was attached' }, { status: 400 })
  }
  if (file.size === 0) {
    return NextResponse.json({ error: 'That file is empty' }, { status: 400 })
  }
  if (file.size > MEDIA_MAX_BYTES) {
    return NextResponse.json({ error: 'Files must be 4 MB or smaller' }, { status: 413 })
  }
  const type = file.type || 'application/octet-stream'
  if (!isAllowedMediaType(type)) {
    return NextResponse.json(
      { error: 'Only MP4 / WebM video, or PNG / JPEG / WebP / SVG images' },
      { status: 415 },
    )
  }

  try {
    const { url, path } = await uploadMedia(store.id, { data: await file.arrayBuffer(), type })
    // Merchants paste this link into settings and the storefront; it must be a
    // full https:// URL (relative paths are rejected by the settings validator).
    // Prefer the request origin on HTTPS (Vercel); fall back to the configured
    // app URL so local/dev uploads still produce a usable https link.
    const origin =
      req.nextUrl.origin.startsWith('https://')
        ? req.nextUrl.origin
        : process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin
    const absoluteUrl = url.startsWith('http') ? url : `${origin}${url}`
    return NextResponse.json({ url: absoluteUrl, path, size: file.size, type })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}