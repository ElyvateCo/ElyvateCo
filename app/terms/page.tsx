import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCurrentStore } from '@/lib/currentStore'
import { isPlatformHost } from '@/lib/platformHost'
import LegalPage, { H2, P, UL, LegalContact } from '@/components/legal/LegalPage'
import { loadLegalDetails, legalNameText, legalUpdatedText, missingLegalFields } from '@/lib/legalSettings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms that apply when you use Elyvate to build and run an online store.',
}

export default async function TermsPage() {
  // These are the platform's own pages. A merchant's storefront has its own
  // policy pages, so /terms on a store address is simply not a page.
  if (!isPlatformHost() && (await getCurrentStore())) notFound()
  const d = await loadLegalDetails()

  return (
    <LegalPage title="Terms of Service" updated={legalUpdatedText(d.updated)} draftNote={missingLegalFields(d).length > 0}>
      <P>
        These terms are an agreement between you and <strong>{legalNameText(d)}</strong> (“Elyvate”, “we”,
        “us”) for the use of the Elyvate platform at elyvateco.com and every store address hosted on it. By creating
        an account you accept these terms.
      </P>

      <H2>1. What Elyvate is</H2>
      <P>
        Elyvate gives merchants the tools to build and operate an online store: a storefront, product and order
        management, delivery areas, coupons, customer accounts and payment options. We provide the software only. We
        are not the seller of the goods listed in any store, we do not hold or ship stock, and we do not collect
        payments owed to merchants.
      </P>

      <H2>2. Your account</H2>
      <UL>
        <li>You must be at least 18 years old and able to enter into a contract.</li>
        <li>You are responsible for the accuracy of the information on your account and for keeping your password secret.</li>
        <li>One person or business should not open accounts to impersonate another business or to evade a suspension.</li>
        <li>You are responsible for everything done through your account, including by staff you give access to.</li>
      </UL>

      <H2>3. Your store and your customers</H2>
      <P>
        You are the seller of record for every order placed in your store. That means you are responsible for the
        products, their description and legality, pricing, stock, delivery, customer service, returns, refunds,
        warranties, and any tax or licence that applies to your sales. You must publish accurate contact and policy
        pages in your store and answer your customers.
      </P>
      <P>
        Disputes between you and your customers are between you and them. We may help where we reasonably can, but we
        are not a party to those disputes and are not liable for their outcome.
      </P>

      <H2>4. Payments</H2>
      <P>
        Cash on delivery and mobile-wallet payments (bKash, Nagad) are collected by you, into your own account or
        number. Elyvate never holds merchant funds. Where online payment credentials are stored, they are encrypted at
        rest and used only to confirm the payments you asked us to confirm.
      </P>
      <P>
        Paid plans are billed to you by us. Plan features, limits and prices are shown on the pricing page and in your
        admin panel. We may change prices with at least 30 days&apos; notice; a change never applies retroactively to a
        period you have already paid for.
      </P>

      <H2>5. Acceptable use</H2>
      <P>
        Your use of Elyvate must follow our <a href="/acceptable-use" className="text-brand-700 underline">Acceptable Use Policy</a>.
        We may suspend or remove a store that breaks these terms, breaks the law, or puts other merchants, their
        customers or the platform at risk. Where it is safe and practical, we will tell you first and give you a
        chance to fix the problem.
      </P>

      <H2>6. Availability and changes</H2>
      <P>
        We work to keep the platform available, but we do not promise uninterrupted service. Maintenance, upstream
        provider outages and events outside our control may interrupt it. We may add, change or remove features; we
        will not remove a feature you are actively paying for without offering a reasonable replacement or a refund
        for the unused period.
      </P>

      <H2>7. Your content</H2>
      <P>
        You keep ownership of the text, images, videos, logos and product data you upload. You grant us the licence
        needed to store, copy and display that content in order to run your store and send your notifications. You
        confirm you have the right to use everything you upload.
      </P>

      <H2>8. Our content</H2>
      <P>
        The Elyvate name, logo, interface and code are ours. These terms do not give you the right to copy, resell or
        rebrand the platform itself.
      </P>

      <H2>9. Liability</H2>
      <P>
        To the extent the law allows, we are not liable for lost profits, lost sales, lost data caused by events
        outside our control, or indirect losses. Our total liability for a claim relating to the platform is limited
        to the amount you paid us in the three months before the claim. Nothing in these terms limits liability that
        cannot legally be limited.
      </P>
      <P>
        You agree to indemnify us against claims from your customers or third parties arising from your products,
        your content, or your breach of these terms.
      </P>

      <H2>10. Ending the agreement</H2>
      <P>
        You may close your account at any time. We may suspend or close an account for a serious or repeated breach,
        for non-payment, or where we are required to by law. After closure we keep your data only as described in our{' '}
        <a href="/privacy" className="text-brand-700 underline">Privacy Policy</a>; export anything you need before you
        close the account.
      </P>

      <H2>11. Changes to these terms</H2>
      <P>
        We may update these terms. A material change will be announced in your admin panel or by email before it takes
        effect. Continuing to use the platform after that date means you accept the updated terms.
      </P>

      <H2>12. Contact</H2>
      <LegalContact name={d.legalName} address={d.address} phone={d.phone} email={d.email} />
      <P>These terms are governed by the laws of Bangladesh, and the courts of Bangladesh have jurisdiction.</P>
    </LegalPage>
  )
}
