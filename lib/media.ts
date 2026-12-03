import { mediaExt, isAllowedMediaType } from './storage'
import { sendDocument, fetchFile } from './telegram'

// Vercel rejects serverless request bodies above ~4.5 MB, and Telegram's getFile
// only serves up to 20 MB. Cap uploads at 4 MB so both limits are safe.
export const MEDIA_MAX_BYTES = 4 * 1024 * 1024

export type MediaUploadResult = { url: string; path: string }

export async function uploadMedia(
  storeId: string,
  file: { data: ArrayBuffer; type: string },
): Promise<MediaUploadResult> {
  const ext = mediaExt(file.type)
  if (!ext) throw new Error('That file type is not supported')

  const filename = `store-${storeId}-${Date.now().toString(36)}.${ext}`
  const fileId = await sendDocument(file.data, file.type, filename)

  // The storefront publishes our own URL; the Telegram file_id is an internal
  // detail (encoded into the path so the proxy can resolve it without a DB).
  return { url: `/api/media/${encodeURIComponent(fileId)}`, path: `tg:${fileId}` }
}

export { isAllowedMediaType, fetchFile }