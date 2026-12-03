'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Copy, Upload, Trash2, ExternalLink, Loader2 } from 'lucide-react'

// Embeds the standalone generator (public/type-garden.html) in an iframe. The
// page works on its own too; here it talks to us over postMessage: it records
// the loop, uploads it to /api/admin/media and hands back the public URL.
const STUDIO_SRC = '/type-garden.html?embed=1&fit=logo'

export default function LogoStudio() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [storeName, setStoreName] = useState('')
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)

  const send = useCallback((msg: Record<string, unknown>) => {
    const win = frame.current?.contentWindow
    if (win) win.postMessage(msg, window.location.origin)
  }, [])

  // Prefill the studio with the store's current name.
  useEffect(() => {
    fetch('/api/admin/settings')
      .then(r => (r.ok ? r.json() : null))
      .then((d: { store_name?: string; logo_video_url?: string | null } | null) => {
        if (!d) return
        setStoreName(d.store_name ?? '')
        setVideoUrl(d.logo_video_url ?? null)
        if (d.store_name) send({ type: 'tg:setText', text: d.store_name })
      })
      .catch(() => {})
  }, [send])

  // The studio announces itself; give it the store name once it is listening.
  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.origin !== window.location.origin) return
      const d = ev.data as { type?: string; url?: string } | null
      if (!d || typeof d.type !== 'string') return
      if (d.type === 'tg:ready') {
        setReady(true)
        if (storeName) send({ type: 'tg:setText', text: storeName })
      }
      if (d.type === 'tg:uploaded' && typeof d.url === 'string') {
        void saveLogo(d.url, 'Logo video uploaded')
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
    // storeName is read lazily by the handler above; re-binding on change is fine
  }, [send, storeName])

  async function saveLogo(url: string | null, okMessage: string) {
    setBusy(true)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logo_video_url: url }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save the logo')
      setVideoUrl(url)
      toast.success(okMessage)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the logo')
    } finally {
      setBusy(false)
    }
  }

  async function uploadExisting(file: File) {
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/media', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed')
      await saveLogo(data.url, 'Video uploaded and set as your logo')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  async function copyUrl() {
    if (!videoUrl) return
    try {
      await navigator.clipboard.writeText(videoUrl)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy — select the link and copy it manually')
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 max-w-6xl">
      <div className="bg-white rounded-2xl shadow-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-surface-200">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-primary">Type garden</p>
            <p className="text-xs text-ink-muted truncate">
              Type to grow · space cuts · backspace withers · enter clears
            </p>
          </div>
          <a
            href="/type-garden.html"
            target="_blank"
            rel="noreferrer"
            className="btn-outline press text-xs flex items-center gap-1.5 shrink-0"
          >
            Open full screen <ExternalLink size={13} />
          </a>
        </div>
        <iframe
          ref={frame}
          src={STUDIO_SRC}
          title="Type garden logo studio"
          className="w-full h-[560px] sm:h-[640px] block border-0 bg-black"
          onLoad={() => {
            setReady(false)
            if (storeName) send({ type: 'tg:setText', text: storeName })
          }}
        />
      </div>

      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-card p-5">
          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-3">Current logo video</p>
          {videoUrl ? (
            <div className="space-y-3">
              <video
                src={videoUrl}
                className="w-full aspect-square rounded-xl bg-black object-contain"
                autoPlay
                muted
                loop
                playsInline
              />
              <div className="flex gap-2">
                <input readOnly value={videoUrl} className="input text-xs" onFocus={e => e.currentTarget.select()} />
                <button type="button" onClick={copyUrl} className="btn-secondary press px-3 shrink-0" aria-label="Copy link">
                  <Copy size={15} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => saveLogo(null, 'Logo video removed')}
                disabled={busy}
                className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1.5 press disabled:opacity-50"
              >
                <Trash2 size={13} /> Remove from storefront
              </button>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              No logo video yet. In the studio, open <span className="font-medium text-ink-primary">Poster</span>,
              pick a motion, then press <span className="font-medium text-ink-primary">Upload video &amp; use as logo</span>.
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-card p-5 space-y-3">
          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider">Upload your own</p>
          <p className="text-xs text-ink-muted">
            Already have an MP4 or WebM? Upload it and we will host it and give you a link you can use anywhere.
          </p>
          <label className={`btn-secondary press inline-flex items-center gap-2 text-sm cursor-pointer ${busy ? 'opacity-60' : ''}`}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
            Choose video
            <input
              type="file"
              accept="video/mp4,video/webm"
              className="hidden"
              disabled={busy}
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) void uploadExisting(f)
                e.target.value = ''
              }}
            />
          </label>
          <p className="text-[11px] text-ink-muted">MP4 or WebM, up to 20 MB.</p>
        </div>

        <div className="bg-surface-50 rounded-2xl p-5">
          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-2">Good to know</p>
          <ul className="text-xs text-ink-muted space-y-1.5 list-disc pl-4">
            <li>The logo replaces your text store name in the header.</li>
            <li>The same link can be pasted into Hero → background video.</li>
            <li>Video recording needs Chrome or Safari; other browsers can still download PNG/SVG.</li>
            <li>First time? Run <code className="text-ink-primary">supabase-migration-logo-studio.sql</code> so uploads have a home.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
