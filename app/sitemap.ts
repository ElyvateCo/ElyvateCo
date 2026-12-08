import type { MetadataRoute } from 'next'
import { PLATFORM_URL } from '@/lib/platformHost'

// Only the platform's public marketing/legal pages belong here. Store pages
// live on their own subdomains and get their own metadata; cart, checkout,
// account and admin pages are deliberately left out.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const pages: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly' }[] = [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/signup', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/refund-policy', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/acceptable-use', priority: 0.3, changeFrequency: 'yearly' },
  ]

  return pages.map(p => ({
    url: `${PLATFORM_URL}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }))
}
