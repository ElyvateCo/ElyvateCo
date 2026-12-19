'use client'
import { useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, Package, Mail, ClipboardCopy, ShoppingBag } from 'lucide-react'
import { useCart } from '@/lib/cartStore'
import { rememberOrder } from '@/lib/myOrders'
import toast from 'react-hot-toast'

export const dynamic = 'force-dynamic'

function OrderSuccessContent() {
  const { clearCart } = useCart()
  const searchParams  = useSearchParams()
  const orderId       = searchParams.get('order')
  const shortId       = orderId ? orderId.slice(0, 8).toUpperCase() : null
  const isCod         = searchParams.get('method') === 'cod'

  useEffect(() => {
    clearCart()
    // Safety net alongside the checkout page's own rememberOrder call — in
    // case this order ID reaches the customer via a different path than
    // the normal in-app flow (e.g. a bookmarked/shared confirmation link).
    if (orderId) rememberOrder(orderId)
  }, [orderId])

  function copyOrderId() {
    if (!shortId) return
    navigator.clipboard?.writeText(shortId)
      .then(() => toast.success('Order ID copied'))
      .catch(() => toast.error('Could not copy. Select the ID and copy it.'))
  }

  return (
    <div className="w-full max-w-lg">
      <div className="card overflow-hidden">
        <div className="relative bg-gradient-to-br from-emerald-500 to-emerald-700 px-6 py-9 text-center">
          <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
          <div className="w-16 h-16 bg-white/20 ring-1 ring-white/40 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
            <CheckCircle2 size={34} className="text-white" />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/75 mb-1">Thank you</p>
          <h1 className="font-display text-3xl font-semibold text-white">Order Confirmed!</h1>
        </div>

        <div className="p-6 sm:p-8">
          {shortId && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-surface-200 bg-surface-50 px-5 py-3.5 mb-5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-0.5">Your Order ID</p>
                <p className="font-mono font-bold text-ink-primary text-xl tracking-wide">#{shortId}</p>
              </div>
              <button
                type="button"
                onClick={copyOrderId}
                className="inline-flex items-center gap-1.5 rounded-xl border border-surface-200 bg-surface-0 px-3 py-2 text-xs font-semibold text-ink-secondary hover:bg-surface-100 hover:text-ink-primary transition-colors shrink-0"
              >
                <ClipboardCopy size={13} /> Copy
              </button>
            </div>
          )}

          <p className="text-sm text-ink-secondary leading-relaxed mb-2">
            {isCod
              ? 'Your order is placed. Please keep the order amount ready in cash — you will pay when it is delivered.'
              : 'Your order is placed.'}{' '}
            The store will contact you on your phone to confirm.
          </p>
          <p className="text-xs text-ink-muted mb-6">Save this Order ID. You need it to track your delivery.</p>

          <div className="flex flex-col gap-3">
            <Link href="/track-order" className="btn-primary w-full flex items-center justify-center gap-2">
              <Package size={16} /> Track My Order
            </Link>
            <Link href="/products" className="btn-secondary w-full flex items-center justify-center gap-2">
              <ShoppingBag size={16} /> Continue Shopping
            </Link>
          </div>

          <div className="flex items-center justify-center gap-2 mt-6 text-xs text-ink-muted text-center">
            <Mail size={13} className="shrink-0" /> Track your order any time with your Order ID and phone number or email.
          </div>
        </div>
      </div>
    </div>
  )
}

export default function OrderSuccessPage() {
  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center section-pad pt-28 pb-24">
      <Suspense fallback={
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      }>
        <OrderSuccessContent />
      </Suspense>
    </div>
  )
}
