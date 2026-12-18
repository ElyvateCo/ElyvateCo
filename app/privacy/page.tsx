import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCurrentStore } from '@/lib/currentStore'
import { isPlatformHost } from '@/lib/platformHost'
import LegalPage, { H2, P, UL, LegalContact } from '@/components/legal/LegalPage'
import { loadLegalDetails, legalNameText, legalUpdatedText, missingLegalFields } from '@/lib/legalSettings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What data Elyvate collects, why, who processes it, and how to get it removed.',
}

export default async function PrivacyPage() {
  if (!isPlatformHost() && (await getCurrentStore())) notFound()
  const d = await loadLegalDetails()

  return (
    <LegalPage title="Privacy Policy" updated={legalUpdatedText(d.updated)} draftNote={missingLegalFields(d).length > 0}>
      <P>
        This policy explains what personal data <strong>{legalNameText(d)}</strong> (“Elyvate”, “we”)
        collects when you use elyvateco.com, the merchant admin panel, or any store hosted on the platform, and what
        we do with it.
      </P>

      <H2>1. Two kinds of data</H2>
      <P>
        <strong>Merchant data</strong> belongs to the store owner who signed up: their email, password (stored only as a
        one-way hash by our authentication provider), store details and settings.
      </P>
      <P>
        <strong>Shopper data</strong> belongs to the customers who order from a store. Each merchant is the controller
        of their own customers&apos; data; Elyvate processes it on the merchant&apos;s behalf so the store can work —
        we do not sell it, rent it, or use it to advertise to those customers.
      </P>

      <H2>2. What we collect</H2>
      <UL>
        <li><strong>Account data:</strong> name, email address, password hash, store name and subdomain.</li>
        <li><strong>Order data:</strong> customer name, phone number, delivery address, order contents, amounts and payment status.</li>
        <li><strong>Content you upload:</strong> product photos and videos, logos, banner media and policy text.</li>
        <li><strong>Technical data:</strong> IP address (used for rate limiting and abuse prevention), browser user agent, and error diagnostics when something crashes.</li>
        <li><strong>Communications:</strong> emails we send you about your account, orders and the service.</li>
      </UL>
      <P>
        We do not ask for and do not want card numbers, national ID documents, or any special-category data. Do not
        upload those to a store.
      </P>

      <H2>3. Why we use it</H2>
      <UL>
        <li>To create and secure your account and sign you in.</li>
        <li>To run your storefront: showing products, taking orders, sending order notifications.</li>
        <li>To confirm online payments you have asked us to confirm.</li>
        <li>To keep the platform working and safe: rate limits, fraud checks, crash diagnostics.</li>
        <li>To meet legal, tax and accounting obligations.</li>
      </UL>

      <H2>4. Who processes it for us</H2>
      <P>We use a small number of service providers, each limited to what they need:</P>
      <UL>
        <li><strong>Supabase</strong> — database, authentication and file storage.</li>
        <li><strong>Vercel</strong> — application hosting and delivery.</li>
        <li><strong>Resend</strong> — transactional email (order and account notifications).</li>
        <li><strong>Telegram</strong> — private storage for merchant-uploaded media (product photos, banners and logos).</li>
        <li><strong>Payment providers chosen by the merchant</strong> — bKash, Nagad or a card gateway, only when the merchant enables them.</li>
      </UL>
      <P>
        Some of these providers store data outside Bangladesh. Where that happens, transfers rely on the providers&apos;
        standard contractual safeguards.
      </P>

      <H2>5. Cookies</H2>
      <P>
        We use only cookies that are needed to make the site work: the login session, the store preview cookie, your
        cart and your light/dark preference. We do not currently use advertising or cross-site tracking cookies, so
        there is no cookie banner. If we add analytics that sets cookies, this policy and a consent notice will be
        updated first.
      </P>

      <H2>6. How long we keep it</H2>
      <UL>
        <li>Account and store data: while the account is open, then up to 90 days after closure for recovery and dispute handling.</li>
        <li>Order records: as long as the merchant needs them, and as required for tax and accounting.</li>
        <li>Error logs: 30 days.</li>
        <li>Backups: rotated on a rolling basis.</li>
      </UL>

      <H2>7. Your rights</H2>
      <P>
        You can ask us for a copy of your data, ask us to correct it, or ask us to delete it. Shoppers should contact
        the store they ordered from; if you contact us instead, we will pass the request to that merchant and help
        them act on it. Write to <a href={`mailto:${d.email}`} className="text-brand-700 underline">{d.email}</a> and we will respond within a reasonable period.
      </P>

      <H2>8. Security</H2>
      <P>
        Data is transmitted over HTTPS, admin routes are protected by session checks on the server, payment
        credentials are encrypted at rest, and database access rules are enforced per store. No system is perfectly
        secure; if a breach affects your data we will tell you and the relevant authority as required.
      </P>

      <H2>9. Children</H2>
      <P>Elyvate is not intended for anyone under 18, and we do not knowingly collect their data.</P>

      <H2>10. Contact</H2>
      <LegalContact name={d.legalName} address={d.address} email={d.email} />
    </LegalPage>
  )
}
