import LogoStudio from '@/components/admin/LogoStudio'

export const metadata = { title: 'Logo studio' }

export default function AdminLogoStudio() {
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-2">Logo studio</h1>
      <p className="text-sm text-ink-muted mb-8 max-w-2xl">
        Type your store name and let it grow. Record the loop as an MP4 and use it as your storefront
        logo, or download a poster for social and print.
      </p>
      <LogoStudio />
    </div>
  )
}
