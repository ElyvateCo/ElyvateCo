'use client'
import { formatPrice } from '@/lib/money'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Package, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react'
import { useAuth } from '@/lib/authContext'
import { supabaseBrowser } from '@/lib/supabase'
import type { Order } from '@/lib/supabase'
import { useStoreId } from '@/lib/storeContext'
import { OrderListSkeleton } from '@/components/store/Skeletons'

const statusStyle = (s: string) => {
  if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
  if (s === 'shipped')   return 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
  if (s === 'fulfilled') return 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
  if (s === 'cancelled') return 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
  return 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
}

const payStyle = (s: string) =>
  s === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
  : s === 'failed' ? 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
  : 'bg-surface-100 text-ink-secondary'

export default function OrderHistoryPage() {
  const storeId = useStoreId()
  const { user, loading } = useAuth()
  const router = useRouter()
  const [orders, setOrders]   = useState<Order[]>([])
  const [fetching, setFetching] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) { router.replace('/account/login'); return }
    if (!user || !storeId) return

    const sb = supabaseBrowser()
    sb.from('orders')
      .select('*')
      .eq('store_id', storeId)
      .eq('customer_email', user.email!)
      .order('created_at', { ascending: false })
      .then(({ data }) => { setOrders(data ?? []); setFetching(false) })
  }, [user, loading, router, storeId])

  if (loading || fetching) return (
    <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24">
      <div className="container-xl max-w-3xl">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/account" className="p-2.5 rounded-xl bg-surface-0 border border-surface-200 text-ink-secondary hover:bg-surface-100 transition-colors" aria-label="Back to account">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <p className="text-xs font-semibold text-brand-600 uppercase tracking-widest mb-1">My Account</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-primary tracking-tight">Order History</h1>
          </div>
        </div>
        <OrderListSkeleton count={3} />
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24">
      <div className="container-xl max-w-3xl">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/account" className="p-2.5 rounded-xl bg-surface-0 border border-surface-200 text-ink-secondary hover:bg-surface-100 transition-colors" aria-label="Back to account">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-brand-600 uppercase tracking-widest mb-1">My Account</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-primary tracking-tight">Order History</h1>
          </div>
          {orders.length > 0 && (
            <span className="shrink-0 rounded-full bg-surface-0 border border-surface-200 px-3 py-1.5 text-xs font-semibold text-ink-secondary shadow-card">
              {orders.length} order{orders.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="card p-12 sm:p-16 text-center">
            <div className="w-16 h-16 bg-brand-50 dark:bg-brand-500/15 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Package size={28} className="text-brand-600 dark:text-brand-300" />
            </div>
            <h2 className="font-display text-xl font-semibold text-ink-primary mb-2">No orders yet</h2>
            <p className="text-sm text-ink-secondary mb-6 max-w-xs mx-auto">When you place an order, it will appear here with its delivery status.</p>
            <Link href="/products" className="btn-primary">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(o => (
              <div key={o.id} className="bg-surface-0 rounded-2xl shadow-card overflow-hidden">
                {/* Row */}
                <button
                  type="button"
                  aria-expanded={expanded === o.id}
                  className="w-full text-left flex items-center gap-4 p-5 cursor-pointer hover:bg-surface-50 transition-colors"
                  onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="font-mono text-xs text-ink-muted">#{o.id.slice(0, 8).toUpperCase()}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${statusStyle(o.order_status)}`}>
                        {o.order_status}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${payStyle(o.payment_status)}`}>
                        {o.payment_status}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-ink-primary truncate">{o.product_name}</p>
                    <p className="text-xs text-ink-muted mt-0.5">{new Date(o.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-3">
                    <div>
                      <p className="font-bold text-ink-primary">{formatPrice(o.total_price)}</p>
                      <p className="text-xs text-ink-muted">Qty: {o.quantity}</p>
                    </div>
                    <span className="w-7 h-7 rounded-lg bg-surface-100 flex items-center justify-center text-ink-muted">
                      {expanded === o.id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </span>
                  </div>
                </button>

                {/* Expanded */}
                {expanded === o.id && (
                  <div className="border-t border-surface-200 p-5 bg-surface-50 grid sm:grid-cols-2 gap-5">
                    <div>
                      <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-2">Shipping To</p>
                      <div className="text-sm text-ink-secondary space-y-0.5">
                        <p className="font-medium text-ink-primary">{o.customer_name}</p>
                        <p>{o.customer_address}</p>
                        <p>{o.customer_city}, {o.customer_zip}</p>
                        <p>{o.customer_country}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-2">Order Summary</p>
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between text-ink-secondary">
                          <span>Subtotal</span>
                          <span>{formatPrice((o.total_price + (o.discount_amount ?? 0)))}</span>
                        </div>
                        {o.coupon_code && (
                          <div className="flex justify-between text-green-600">
                            <span>Coupon ({o.coupon_code})</span>
                            <span>−{formatPrice((o.discount_amount ?? 0))}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-ink-primary border-t border-surface-200 pt-1 mt-1">
                          <span>Total Paid</span>
                          <span>{formatPrice(o.total_price)}</span>
                        </div>
                      </div>
                      <Link href="/track-order" className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-brand-600 hover:underline">
                        Track this order <ChevronUp size={12} className="rotate-90" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
