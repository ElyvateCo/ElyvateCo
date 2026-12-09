'use client'
import { useEffect, useState } from 'react'
import type { HeroSection } from '@/lib/supabase'
import { isHttpsUrl, checkLink } from '@/lib/mediaLinks'
import { Monitor, Smartphone, Video, Image as ImageIcon, Upload, Loader2, Trash2 } from 'lucide-react'
import Image from 'next/image'
import toast from 'react-hot-toast'
import VideoTemplatePicker from '@/components/admin/VideoTemplatePicker'

export default function AdminHero() {
  const [hero, setHero] = useState<Partial<HeroSection>>({})
  const [saving, setSaving] = useState(false)

  const morphWordsPreview = (hero.headline_morph_words ?? '')
    .split(/\r?\n/).map(w => w.trim()).filter(Boolean)
  const isAnimated = morphWordsPreview.length >= 2

  useEffect(() => {
    fetch('/api/admin/hero')
      .then(r => r.json())
      .then(data => { if (data && !data.error) setHero(data) })
  }, [])

  async function handleSave() {
    for (const [key, label] of [
      ['bg_image', 'Desktop image link'], ['bg_video', 'Desktop video link'],
      ['bg_image_mobile', 'Mobile image link'], ['bg_video_mobile', 'Mobile video link'],
    ] as const) {
      const r = checkLink(hero[key], label)
      if (!r.ok) { toast.error(r.error); return }
    }
    setSaving(true)
    try {
      const res = await fetch('/api/admin/hero', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hero),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      toast.success('Hero section saved!')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-8">Hero Section</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form */}
        <div className="bg-surface-0 rounded-2xl shadow-card p-6 space-y-5">
          <div>
            <label className="label">Headline</label>
            <input
              className="input" placeholder="Elevate Your Space"
              value={hero.headline ?? ''}
              onChange={e => setHero(h => ({ ...h, headline: e.target.value }))}
            />
            <p className="text-xs text-ink-muted mt-1.5">Used as-is unless you add animated words below.</p>
          </div>
          <div>
            <label className="label">Animated Headline Words (optional)</label>
            <textarea
              className="input resize-none min-h-[90px] font-mono text-sm"
              placeholder={'Elevate\nYour Space\nYour Mood'}
              value={hero.headline_morph_words ?? ''}
              onChange={e => setHero(h => ({ ...h, headline_morph_words: e.target.value }))}
            />
            <p className="text-xs text-ink-muted mt-1.5">
              One word or short phrase per line. Add <strong>2 or more</strong> and the headline will morph between
              them in a loop instead of showing the static Headline above. Leave empty to keep it static.
            </p>
          </div>
          <div>
            <label className="label">Subheadline</label>
            <textarea
              className="input resize-none min-h-[80px]"
              placeholder="A short line about your store"
              value={hero.subheadline ?? ''}
              onChange={e => setHero(h => ({ ...h, subheadline: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">CTA Button Text</label>
              <input
                className="input" placeholder="Shop Now"
                value={hero.cta_text ?? ''}
                onChange={e => setHero(h => ({ ...h, cta_text: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">CTA Link</label>
              <input
                className="input" placeholder="/products"
                value={hero.cta_link ?? ''}
                onChange={e => setHero(h => ({ ...h, cta_link: e.target.value }))}
              />
            </div>
          </div>

          {/* Desktop Background */}
          <div className="border-t border-surface-200 pt-5">
            <label className="label flex items-center gap-2">
              <Monitor size={14} />
              Desktop / Laptop Banner
            </label>

            <MediaUploader
              kind="image"
              label="Background image"
              value={hero.bg_image ?? ''}
              onChange={url => setHero(h => ({ ...h, bg_image: url }))}
              hint="Recommended: 1920×1080px or larger, landscape. Used as the poster while the video loads."
            />

            {/* Ready-made videos from the platform */}
            <div className="mt-4">
              <VideoTemplatePicker
                current={hero.bg_video}
                onPick={url => { setHero(h => ({ ...h, bg_video: url })); toast.success('Video selected — press Save') }}
              />
            </div>

            {/* Desktop video */}
            <MediaUploader
              kind="video"
              label="Background video (optional)"
              value={hero.bg_video ?? ''}
              onChange={url => setHero(h => ({ ...h, bg_video: url }))}
              hint="If set, this video plays instead of the image above. The image above is used as a poster/fallback either way."
            />
          </div>

          {/* Mobile Background */}
          <div className="border-t border-surface-200 pt-5">
            <label className="label flex items-center gap-2">
              <Smartphone size={14} />
              Mobile Banner
            </label>

            <MediaUploader
              kind="image"
              label="Background image"
              value={hero.bg_image_mobile ?? ''}
              onChange={url => setHero(h => ({ ...h, bg_image_mobile: url }))}
              previewClass="aspect-[9/16] max-w-[180px]"
              hint="Recommended: 1080×1920px (9:16), subject centered. Falls back to the desktop image if not set."
            />

            {/* Mobile video */}
            <MediaUploader
              kind="video"
              label="Background video (optional)"
              value={hero.bg_video_mobile ?? ''}
              onChange={url => setHero(h => ({ ...h, bg_video_mobile: url }))}
              previewClass="aspect-[9/16] max-w-[180px]"
              hint="Falls back to the desktop video if not set."
            />
          </div>

          <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
            {saving ? 'Saving...' : 'Save Hero Section'}
          </button>
        </div>

        {/* Preview */}
        <div className="space-y-6">
          {/* Desktop preview */}
          <div>
            <p className="label mb-3 flex items-center gap-2">
              <Monitor size={14} />
              Desktop Preview
            </p>
            <div className="relative rounded-2xl overflow-hidden aspect-video bg-[#070a0f] flex items-center">
              {hero.bg_video ? (
                <video
                  src={hero.bg_video}
                  poster={hero.bg_image || undefined}
                  autoPlay muted loop playsInline
                  className="absolute inset-0 w-full h-full object-cover opacity-70"
                />
              ) : isHttpsUrl(hero.bg_image) ? (
                <Image src={hero.bg_image} alt="" fill className="object-cover opacity-70" />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-transparent" />
              <div className="relative z-10 p-6">
                <p className="text-brand-400 text-xs font-semibold tracking-widest uppercase mb-2">New Collection</p>
                <h2 className="font-display text-xl font-bold text-white mb-2 flex items-center gap-2">
                  {isAnimated ? morphWordsPreview[0] : (hero.headline || 'Elevate Your Space')}
                  {isAnimated && <span className="text-[9px] font-sans font-semibold bg-brand-600 px-1.5 py-0.5 rounded-md tracking-wide">ANIMATED</span>}
                </h2>
                <p className="text-white/70 text-xs mb-4 max-w-xs">{hero.subheadline || 'Your subheadline here...'}</p>
                <span className="bg-brand-600 text-white text-xs px-4 py-2 rounded-xl font-medium">
                  {hero.cta_text || 'Shop Now'}
                </span>
              </div>
            </div>
          </div>

          {/* Mobile preview */}
          <div>
            <p className="label mb-3 flex items-center gap-2">
              <Smartphone size={14} />
              Mobile Preview
            </p>
            <div className="relative rounded-2xl overflow-hidden aspect-[9/16] max-w-[220px] bg-[#070a0f] flex items-end">
              {(hero.bg_video_mobile || hero.bg_video) ? (
                <video
                  src={(hero.bg_video_mobile || hero.bg_video) as string}
                  poster={(hero.bg_image_mobile || hero.bg_image) || undefined}
                  autoPlay muted loop playsInline
                  className="absolute inset-0 w-full h-full object-cover opacity-70"
                />
              ) : isHttpsUrl(hero.bg_image_mobile || hero.bg_image) ? (
                <Image src={(hero.bg_image_mobile || hero.bg_image) as string} alt="" fill className="object-cover opacity-70" />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
              <div className="relative z-10 p-4 pb-8">
                <p className="text-brand-400 text-[10px] font-semibold tracking-widest uppercase mb-1.5">New Collection</p>
                <h2 className="font-display text-base font-bold text-white mb-1.5 leading-tight flex items-center gap-1.5">
                  {isAnimated ? morphWordsPreview[0] : (hero.headline || 'Elevate Your Space')}
                  {isAnimated && <span className="text-[8px] font-sans font-semibold bg-brand-600 px-1 py-0.5 rounded tracking-wide">ANIM</span>}
                </h2>
                <span className="inline-block bg-brand-600 text-white text-[10px] px-3 py-1.5 rounded-lg font-medium">
                  {hero.cta_text || 'Shop Now'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Upload a background image or video straight from the phone/computer. The file
// goes to our private Telegram channel via /api/admin/media and comes back as a
// link on our own domain, which is what the hero section displays. Merchants
// never see or type a link.
function MediaUploader({ kind, label, hint, value, onChange, previewClass = 'aspect-video' }: {
  kind: 'image' | 'video'
  label: string
  hint?: string
  value: string
  onChange: (url: string) => void
  previewClass?: string
}) {
  const [busy, setBusy] = useState(false)
  const isVideo = kind === 'video'

  async function upload(file: File) {
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/media', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed')
      onChange(data.url)
      toast.success(`${isVideo ? 'Video' : 'Image'} uploaded — press Save Hero Section`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-3">
      <label className="label flex items-center gap-2">
        {isVideo ? <Video size={14} /> : <ImageIcon size={14} />}
        {label}
      </label>

      {value && (
        <div className={`relative rounded-2xl overflow-hidden mb-3 bg-[#070a0f] ${previewClass}`}>
          {isVideo ? (
            <video src={value} className="w-full h-full object-cover" muted loop playsInline autoPlay />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="w-full h-full object-cover" />
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className={`btn-secondary press inline-flex items-center gap-2 text-sm cursor-pointer ${busy ? 'opacity-60 pointer-events-none' : ''}`}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          {busy ? 'Uploading…' : value ? (isVideo ? 'Replace video' : 'Replace image') : (isVideo ? 'Upload video' : 'Upload image')}
          <input
            type="file"
            accept={isVideo ? 'video/mp4,video/webm' : 'image/png,image/jpeg,image/webp,image/svg+xml'}
            className="hidden"
            disabled={busy}
            onChange={e => {
              const f = e.target.files?.[0]
              if (f) void upload(f)
              e.target.value = ''
            }}
          />
        </label>

        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1.5 press"
          >
            <Trash2 size={13} /> Remove
          </button>
        )}
      </div>

      <p className="text-xs text-ink-muted mt-1.5">
        {isVideo ? 'MP4 or WebM' : 'PNG, JPEG, WebP or SVG'}, up to 4 MB. {hint}
      </p>
    </div>
  )
}
