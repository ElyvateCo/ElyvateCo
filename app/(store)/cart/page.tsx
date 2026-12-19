'use client'
import { formatPrice } from '@/lib/money'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Trash2, ArrowRight, ShoppingBag, ShieldCheck } from 'lucide-react'
import { useCart } from '@/lib/cartStore'
import { useAuth } from '@/lib/authContext'
import AuthModal from '@/components/store/AuthModal'

export const dynamic = 'force-dynamic'

export default function CartPage() {
  const { items, removeItem, updateQuantity, total } = useCart()
  const { user, loading } = useAuth()
  const router = useRouter()
  const [showAuthModal, setShowAuthModal] = useState(false)

  function fireCheckoutIntentEmail() {
    // Fire-and-forget — never await this or block navigation on it.
    // This is just a "heads up" notification, not critical to the purchase flow.
    fetch('/api/checkout/intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(i => ({ name: i.name, price: i.price, quantity: i.quantity })),
        total: total(),
        customerEmail: user?.email ?? null,
      }),
    }).catch(() => { /* silently ignore — never disrupt the customer */ })
  }

  function handleCheckoutClick() {
    // If auth is still loading, wait
    if (loading) return
    // Notify admin immediately that someone is checking out — before any form is filled
    fireCheckoutIntentEmail()
    // If already logged in, go straight to checkout
    if (user) { router.push('/checkout'); return }
    // Otherwise show the popup
    setShowAuthModal(true)
  }

  const itemCount = items.reduce((n, i) => n + i.quantity, 0)

  if (items.length === 0) return (
    <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24 flex items-center">
      <div className="container-xl max-w-md">
        <div className="card p-8 sm:p-10 text-center">
          <div className="w-16 h-16 bg-brand-50 dark:bg-brand-500/15 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <ShoppingBag size={28} className="text-brand-600 dark:text-brand-300" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-ink-primary">Your cart is empty</h2>
          <p className="text-ink-secondary text-sm mt-2 mb-7">Add some products to get started.</p>
          <Link href="/products" className="btn-primary">Browse Products</Link>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24">
        <div className="container-xl">
          <div className="mb-10">
            <p className="text-xs font-semibold text-brand-600 uppercase tracking-widest mb-2">Your bag</p>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-primary tracking-tight">Your Cart</h1>
              <span className="rounded-full bg-surface-0 border border-surface-200 px-3 py-1 text-xs font-semibold text-ink-secondary shadow-card">{itemCount} item{itemCount === 1 ? '' : 's'}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 min-w-0">
            {/* Items */}
            <div className="lg:col-span-2 space-y-4 min-w-0 w-full">
              {items.map(item => (
                <div key={item.id} className="card p-4 min-w-0 w-full">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-surface-100 shrink-0">
                      {item.image && <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0 overflow-hidden">
                      <Link href={`/products/${item.slug}`} className="font-semibold text-sm text-ink-primary hover:text-brand-600 break-words [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden">
                        {item.name}
                      </Link>
                      <p className="text-brand-600 font-bold mt-1">{formatPrice(item.price)}</p>
                    </div>
                    {/* Qty + delete sit inline on desktop only */}
                    <div className="hidden sm:flex items-center bg-surface-50 border border-surface-200 rounded-xl overflow-hidden shrink-0">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label={`Decrease quantity of ${item.name}`} className="w-9 h-9 flex items-center justify-center hover:bg-surface-100 text-ink-primary text-base transition-colors">−</button>
                      <span className="w-8 text-center text-sm font-semibold text-ink-primary">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label={`Increase quantity of ${item.name}`} className="w-9 h-9 flex items-center justify-center hover:bg-surface-100 text-ink-primary text-base transition-colors">+</button>
                    </div>
                    <button onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name} from cart`} className="hidden sm:flex p-2.5 rounded-xl text-ink-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors shrink-0">
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Qty + delete drop to their own row on mobile */}
                  <div className="flex sm:hidden items-center justify-between gap-3 mt-3 pt-3 border-t border-surface-100">
                    <div className="flex items-center bg-surface-50 border border-surface-200 rounded-xl overflow-hidden shrink-0">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label={`Decrease quantity of ${item.name}`} className="w-9 h-9 flex items-center justify-center hover:bg-surface-100 text-ink-primary text-base">−</button>
                      <span className="w-8 text-center text-sm font-semibold text-ink-primary">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label={`Increase quantity of ${item.name}`} className="w-9 h-9 flex items-center justify-center hover:bg-surface-100 text-ink-primary text-base">+</button>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="card p-6 h-fit lg:sticky lg:top-24 min-w-0 w-full">
              <h2 className="font-display text-xl font-semibold text-ink-primary mb-1">Order Summary</h2>
              <p className="text-xs text-ink-muted mb-6">Delivery is added at checkout based on your area.</p>
              <div className="space-y-3 mb-6">
                {items.map(item => (
                  <div key={item.id} className="flex justify-between gap-3 text-sm">
                    <span className="text-ink-secondary min-w-0 break-words">{item.name} <span className="text-ink-muted">× {item.quantity}</span></span>
                    <span className="font-medium shrink-0 text-ink-primary">{formatPrice((item.price * item.quantity))}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-surface-200 pt-4 mb-6">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-semibold text-ink-secondary">Subtotal</span>
                  <span className="font-display font-semibold text-2xl text-ink-primary">{formatPrice(total())}</span>
                </div>
              </div>
              <button
                onClick={handleCheckoutClick}
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Checking…' : 'Checkout'} <ArrowRight size={16} />
              </button>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
                <ShieldCheck size={13} className="shrink-0" /> Safe checkout. You can sign in or continue as guest.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Auth popup */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onContinueAsGuest={() => { setShowAuthModal(false); router.push('/checkout') }}
          onAuthSuccess={() => { setShowAuthModal(false); router.push('/checkout') }}
        />
      )}
    </>
  )
}
