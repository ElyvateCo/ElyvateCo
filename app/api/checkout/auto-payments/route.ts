import { NextResponse } from 'next/server'
import { getCurrentStore } from '@/lib/currentStore'
import { featureAllowed } from '@/lib/plans'

export const dynamic = 'force-dynamic'

// Public yes/no for the checkout page: may this store show the automatic
// bKash/Nagad buttons right now? The checkout API checks the same rule again,
// so this only decides what the customer sees.
export async function GET() {
  const store = await getCurrentStore()
  if (!store) return NextResponse.json({ autoPayments: false })
  const access = await featureAllowed(store, 'auto_payments')
  return NextResponse.json({ autoPayments: access.allowed })
}
