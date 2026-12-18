import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCurrentStore } from '@/lib/currentStore'
import { isPlatformHost } from '@/lib/platformHost'
import LegalPage, { H2, P, UL } from '@/components/legal/LegalPage'
import { loadLegalDetails, legalNameText, legalAddressText, legalUpdatedText, missingLegalFields, dayText } from '@/lib/legalSettings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'How refunds work for Elyvate subscriptions, and who handles refunds for store orders.',
}

export default async function RefundPolicyPage() {
  if (!isPlatformHost() && (await getCurrentStore())) notFound()
  const d = await loadLegalDetails()

  return (
    <LegalPage title="Refund Policy" updated={legalUpdatedText(d.updated)} draftNote={missingLegalFields(d).length > 0}>
      <P>
        This policy covers two completely separate things: what you pay <strong>us</strong> for an Elyvate plan, and
        what a shopper pays <strong>a merchant</strong> for an order. Please read the section that applies to you.
      </P>

      <H2>1. Elyvate plan subscriptions (merchants)</H2>
      <P>
        If you upgrade to a paid plan and it is not what you expected, tell us within{' '}
        <strong>{dayText(d.refundDays)}</strong> of the charge and we will refund that charge in full, provided the paid features have
        not been substantially used. After that window, a plan can be cancelled at any time and stops renewing at the
        end of the period you have already paid for; the unused part of a period is refunded at our discretion.
      </P>
      <UL>
        <li>Refunds go back to the original payment method.</li>
        <li>We may refuse a refund where an account was suspended for breaking our terms.</li>
        <li>If we withdraw a paid feature you rely on, we will offer a replacement or refund the unused period.</li>
      </UL>

      <H2>2. Store orders (shoppers)</H2>
      <P>
        Orders placed in a store belong to that merchant. The merchant is the seller and sets their own return,
        exchange and refund rules. Elyvate does not hold merchant funds and cannot reverse a cash-on-delivery payment
        or a bKash/Nagad transfer made to a merchant.
      </P>
      <P>
        If you have a problem with an order, contact the store first — the contact details are on the store&apos;s own
        page. If a merchant refuses to respond at all, write to{' '}
        <a href={`mailto:${d.email}`} className="text-brand-700 underline">{d.email}</a> with your order number and we
        will try to put you in touch and, where the merchant&apos;s behaviour breaks our{' '}
        <a href="/acceptable-use" className="text-brand-700 underline">Acceptable Use Policy</a>, act on the store.
      </P>

      <H2>3. Cancelled and unpaid orders</H2>
      <P>
        An online payment that is started but never completed is cancelled automatically once the payment provider
        confirms it was not paid; stock and coupons reserved for it are released. Nothing is charged in that case.
      </P>

      <H2>4. If the platform closes</H2>
      <P>
        If we shut down the platform, we will give at least <strong>{dayText(d.noticeDays)}</strong> notice by email and in the
        admin panel so you can export your products, customers and orders. Any prepaid subscription period that we
        cannot serve will be refunded on a pro-rata basis.
      </P>

      <H2>5. How to ask</H2>
      <P>
        Email <a href={`mailto:${d.email}`} className="text-brand-700 underline">{d.email}</a> from the address on your account,
        with the store name and the payment reference. We aim to answer within <strong>{dayText(d.replyDays, 'business day')}</strong>.
      </P>
      <P>
        <strong>{legalNameText(d)}</strong> · <strong>{legalAddressText(d)}</strong> ·{' '}
        <a href={`mailto:${d.email}`} className="text-brand-700 underline">{d.email}</a>
      </P>
    </LegalPage>
  )
}
