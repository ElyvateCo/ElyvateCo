// Telegram Bot API helpers for merchant media (logo loops and uploaded
// videos). Files are sent to a private channel we own; Telegram hands back a
// permanent file_id. The download URL (which contains the bot token) is only
// ever used server-side — the storefront gets our own /api/media/[id] URL.
//
// Limits: 50 MB upload, 20 MB download (getFile). Keep uploads small.

const API = 'https://api.telegram.org'

function token(): string {
  const t = process.env.TELEGRAM_BOT_TOKEN
  if (!t) throw new Error('TELEGRAM_BOT_TOKEN is not set')
  return t
}

function chatId(): string {
  const c = process.env.TELEGRAM_CHAT_ID
  if (!c) throw new Error('TELEGRAM_CHAT_ID is not set')
  return c
}

// Plain text message to the same private chat. Used for uptime alerts.
export async function sendMessage(text: string): Promise<void> {
  const res = await fetch(`${API}/bot${token()}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId(), text, disable_web_page_preview: true }),
  })
  const json = (await res.json()) as { ok: boolean; description?: string }
  if (!json.ok) throw new Error(json.description || 'Telegram message failed')
}

export async function sendVideo(
  buffer: ArrayBuffer,
  mime: string,
  filename: string,
): Promise<string> {
  const form = new FormData()
  form.append('chat_id', chatId())
  form.append('video', new Blob([buffer], { type: mime }), filename)
  const res = await fetch(`${API}/bot${token()}/sendVideo`, { method: 'POST', body: form })
  const json = (await res.json()) as { ok: boolean; description?: string; result?: { video?: { file_id?: string } } }
  if (!json.ok) throw new Error(json.description || 'Telegram upload failed')
  const fileId = json.result?.video?.file_id
  if (!fileId) throw new Error('Telegram did not return a file id')
  return fileId
}

// sendDocument accepts any file type (WebM, images, etc.) without Telegram's
// video-format restrictions, and still returns a permanent file_id.
export async function sendDocument(
  buffer: ArrayBuffer,
  mime: string,
  filename: string,
): Promise<string> {
  const form = new FormData()
  form.append('chat_id', chatId())
  form.append('document', new Blob([buffer], { type: mime }), filename)
  const res = await fetch(`${API}/bot${token()}/sendDocument`, { method: 'POST', body: form })
  const json = (await res.json()) as { ok: boolean; description?: string; result?: { document?: { file_id?: string } } }
  if (!json.ok) throw new Error(json.description || 'Telegram upload failed')
  const fileId = json.result?.document?.file_id
  if (!fileId) throw new Error('Telegram did not return a file id')
  return fileId
}

export async function getFile(
  fileId: string,
): Promise<{ filePath: string; mimeType: string; fileSize?: number }> {
  const res = await fetch(`${API}/bot${token()}/getFile?file_id=${encodeURIComponent(fileId)}`)
  const json = (await res.json()) as {
    ok: boolean
    description?: string
    result?: { file_path?: string; mime_type?: string; file_size?: number }
  }
  if (!json.ok || !json.result?.file_path) {
    throw new Error(json.description || 'Telegram getFile failed')
  }
  return {
    filePath: json.result.file_path,
    mimeType: json.result.mime_type || 'application/octet-stream',
    fileSize: json.result.file_size,
  }
}

export async function fetchFile(
  fileId: string,
): Promise<{ stream: ReadableStream<Uint8Array>; mimeType: string; size?: number }> {
  const { filePath, mimeType, fileSize } = await getFile(fileId)
  const url = `${API}/file/bot${token()}/${filePath}`
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error('Could not download file from Telegram')
  return { stream: res.body, mimeType, size: fileSize }
}