import Link from 'next/link'
import Image from 'next/image'
import type { Category } from '@/lib/supabase'
import type { TileVariant } from '@/lib/themes/types'
import { FolderTree } from 'lucide-react'

// Category tiles, three shapes (set by the theme):
//   rounded – picture with the name laid over it (the original)
//   square  – tall picture, name underneath (editorial)
//   circle  – round picture, name underneath (friendly)
export default function CategoryShowcase({ categories, tiles = 'rounded' }: { categories: Category[]; tiles?: TileVariant }) {
  if (categories.length === 0) return null

  const placeholder = (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-100 to-brand-50">
      <FolderTree size={28} className="text-brand-400" />
    </div>
  )

  return (
    <section className="section-pad py-10 sm:py-14 bg-surface-50">
      <div className="container-xl">
        <div className="mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary">
            Shop by Category
          </h2>
        </div>

        {tiles === 'rounded' ? (
          <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible scrollbar-hide">
            {categories.map(cat => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.name)}`}
                className="group relative shrink-0 w-40 sm:w-auto aspect-square rounded-2xl overflow-hidden bg-surface-200"
              >
                {cat.image_url ? (
                  <Image
                    src={cat.image_url}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 160px, 25vw"
                    className="object-cover zoom-img"
                  />
                ) : placeholder}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                <span className="absolute bottom-3 left-3 right-3 text-white font-display font-semibold text-sm sm:text-base leading-tight">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex gap-4 sm:gap-6 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible scrollbar-hide">
            {categories.map(cat => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.name)}`}
                className={`group shrink-0 sm:w-auto ${tiles === 'circle' ? 'w-28 text-center' : 'w-40'}`}
              >
                <div className={`relative overflow-hidden bg-surface-200 ${tiles === 'circle' ? 'aspect-square rounded-full mx-auto' : 'aspect-[4/5]'}`}>
                  {cat.image_url ? (
                    <Image
                      src={cat.image_url}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 160px, 25vw"
                      className="object-cover zoom-img"
                    />
                  ) : placeholder}
                </div>
                <span className="mt-3 block font-display font-semibold text-sm sm:text-base text-ink-primary leading-tight">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
