import type { MetadataRoute } from 'next'
import { PLATFORM_URL } from '@/lib/platformHost'

// Crawlers may index the marketing and legal pages, never the app itself:
// API routes, the platform admin, merchant admin, onboarding and anything
// that only makes sense with a session.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/rafiixr',
          '/go-admin',
          '/go-admin/',
          '/onboarding',
          '/login',
          '/forgot-password',
          '/reset-password',
          '/cart',
          '/checkout',
          '/account',
        ],
      },
    ],
    sitemap: `${PLATFORM_URL}/sitemap.xml`,
    host: PLATFORM_URL,
  }
}
