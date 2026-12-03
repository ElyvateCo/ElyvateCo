import { supabaseAdmin } from './supabase'

// Merchant media (currently the generated logo loop, plus any video they
// upload from the admin panel). Files live in one public bucket and are
// written only by the server with the service role — the browser never gets
// a storage key, and every path is namespaced by store id.
export const MEDIA_BUCKET = 'store-media'
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024 // 20 MB

const EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
}

export function isAllowedMediaType(type: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXT, type)
}

export function mediaExt(type: string): string | null {
  return EXT[type] ?? null
}

export type UploadResult = { url: string; path: string }

/**
 * Upload bytes for a store and return its public URL.
 * Throws with a message that is safe to show a merchant.
 */
export async function uploadStoreMedia(
  storeId: string,
  file: { data: ArrayBuffer; type: string },
  prefix = 'media',
): Promise<UploadResult> {
  const ext = mediaExt(file.type)
  if (!ext) throw new Error('That file type is not supported')

  const rand = Math.random().toString(36).slice(2, 8)
  const path = `stores/${storeId}/${prefix}-${Date.now().toString(36)}-${rand}.${ext}`
  const db = supabaseAdmin()

  const { error } = await db.storage.from(MEDIA_BUCKET).upload(path, new Uint8Array(file.data), {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) {
    // The most common cause by far is the bucket not existing yet.
    if (/bucket/i.test(error.message)) {
      throw new Error('The "store-media" bucket is missing — run supabase-migration-logo-studio.sql in Supabase.')
    }
    throw new Error(error.message)
  }

  const { data } = db.storage.from(MEDIA_BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, path }
}
