'use client'
import { formatPrice } from '@/lib/money'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, ShoppingCart, X, ArrowRight, LogIn } from 'lucide-react'
import { useWishlist } from '@/lib/wishlistStore'
import { useCart } from '@/lib/cartStore'
import toast from 'react-hot-toast'

export default function WishlistPage() {
  const { items, removeItem, loading, isLoggedIn } = useWishlist()
  const { addItemMinimal } = useCart()
  const [moving, setMoving] = useState<string | null>(null)

  function handleMoveToCart(item: typeof items[number]) {
    if (item.stock_status === 'out_of_stock') {
      toast.error('This item is currently out of stock')
      return
    }
    setMoving(item.id)
    addItemMinimal({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      slug: item.slug,
    })
    toast.success(`${item.name} added to cart!`)
    setTimeout(() => {
      removeItem(item.id)
      setMoving(null)
    }, 300)
  }

  // Logged-out state — wishlist is account-bound, so guests need to sign in first
  if (!loading && !isLoggedIn) return (
    <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24 flex items-center">
      <div className="container-xl max-w-md">
        <div className="card p-8 sm:p-10 text-center">
          <div className="w-16 h-16 bg-brand-50 dark:bg-brand-500/15 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Heart size={28} className="text-brand-600 dark:text-brand-300" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink-primary text-center">Sign in to save favorites</h2>
          <p className="text-ink-secondary text-sm text-center max-w-xs mx-auto mt-2 mb-7">Your wishlist is saved to your account, so it follows you across any device you log into.</p>
          <Link href="/account/login" className="btn-primary w-full flex items-center justify-center gap-2">
            <LogIn size={16} /> Sign In
          </Link>
        </div>
      </div>
    </div>
  )

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50">
      <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (items.length === 0) return (
    <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24 flex items-center">
      <div className="container-xl max-w-md">
        <div className="card p-8 sm:p-10 text-center">
          <div className="w-16 h-16 bg-rose-50 dark:bg-rose-500/15 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Heart size={28} className="text-rose-400 dark:text-rose-300" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink-primary">Your wishlist is empty</h2>
          <p className="text-ink-secondary text-sm text-center max-w-xs mx-auto mt-2 mb-7">Tap the heart icon on any product to save it here for later.</p>
          <Link href="/products" className="btn-primary">Browse Products</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24">
      <div className="container-xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-brand-600 uppercase tracking-widest mb-2">Saved items</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-primary tracking-tight">Your Favorites</h1>
            <p className="text-ink-secondary text-sm mt-2">{items.length} item{items.length !== 1 ? 's' : ''} saved for later</p>
          </div>
          <Link href="/account" className="text-sm font-medium text-ink-secondary hover:text-brand-600 inline-flex items-center gap-1.5 transition-colors">
            <ArrowRight size={14} className="rotate-180" /> Back to account
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
          {items.map(item => (
            <div key={item.id} className="card overflow-hidden min-w-0 w-full group">
              <div className="relative">
                <Link href={`/products/${item.slug}`} className="block">
                  <div className="relative aspect-square bg-surface-100 overflow-hidden">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    {item.stock_status === 'out_of_stock' && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-surface-0 text-ink-primary text-xs font-semibold px-3 py-1.5 rounded-xl">Out of Stock</span>
                      </div>
                    )}
                  </div>
                </Link>
                <button
                  onClick={() => removeItem(item.id)}
                  aria-label="Remove from wishlist"
                  className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-surface-0/90 backdrop-blur-sm shadow-card flex items-center justify-center text-ink-muted hover:text-red-500 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="p-4">
                <Link href={`/products/${item.slug}`}>
                  <h3 className="text-sm font-semibold text-ink-primary leading-snug mt-1 mb-2 break-words [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden hover:text-brand-600 transition-colors">
                    {item.name}
                  </h3>
                </Link>

                <div className="flex items-center gap-2 mb-3">
                  <span className="text-base font-bold text-ink-primary">{formatPrice(item.price)}</span>
                  {item.compare_price && (
                    <span className="text-xs text-ink-muted line-through">{formatPrice(item.compare_price)}</span>
                  )}
                </div>

                <button
                  onClick={() => handleMoveToCart(item)}
                  disabled={item.stock_status === 'out_of_stock' || moving === item.id}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {moving === item.id ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <><ShoppingCart size={14} /> Add to Cart</>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link href="/products" className="text-sm text-brand-600 font-medium hover:underline inline-flex items-center gap-1">
            Continue shopping <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  )
}
