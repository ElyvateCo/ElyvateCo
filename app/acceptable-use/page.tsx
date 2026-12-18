import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCurrentStore } from '@/lib/currentStore'
import { isPlatformHost } from '@/lib/platformHost'
import LegalPage, { H2, P, UL } from '@/components/legal/LegalPage'
import { loadLegalDetails, legalNameText, legalAddressText, legalUpdatedText, missingLegalFields } from '@/lib/legalSettings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Acceptable Use Policy',
  description: 'What may and may not be sold or done on an Elyvate store, and what happens if a store breaks the rules.',
}

export default async function AcceptableUsePage() {
  if (!isPlatformHost() && (await getCurrentStore())) notFound()
  const d = await loadLegalDetails()

  return (
    <LegalPage title="Acceptable Use Policy" updated={legalUpdatedText(d.updated)} draftNote={missingLegalFields(d).length > 0}>
      <P>
        Elyvate stores are public shops with real customers. This policy keeps them safe and keeps the platform able
        to take payments and stay online. It applies to every store hosted on elyvateco.com.
      </P>

      <H2>1. Prohibited products and services</H2>
      <P>Do not list, sell or advertise:</P>
      <UL>
        <li>Anything illegal in Bangladesh or in the buyer&apos;s country, including smuggled, counterfeit or stolen goods.</li>
        <li>Weapons, ammunition, explosives, and items designed to injure.</li>
        <li>Drugs, narcotics, and unapproved medicines or medical devices.</li>
        <li>Pornography, sexual content involving minors, and any sexual services.</li>
        <li>Live animals, human remains, and endangered species or wildlife products.</li>
        <li>Tobacco, vaping products and alcohol where their sale is restricted or requires a licence you do not hold.</li>
        <li>Recalled products, and products that are unsafe or misdescribed.</li>
        <li>Financial services that require a licence you do not hold: lending, gambling, betting, crypto investment schemes, multi-level marketing.</li>
        <li>Personal data lists, hacked accounts, malware, or tools whose main purpose is to break into systems.</li>
        <li>Anything that infringes someone else&apos;s copyright, trademark or design rights.</li>
      </UL>

      <H2>2. Prohibited behaviour</H2>
      <UL>
        <li>Impersonating another business, brand or person.</li>
        <li>Fake reviews, fake orders, or inflated ratings.</li>
        <li>Taking payment and never delivering, or repeatedly failing to deliver.</li>
        <li>Using the platform to send spam or unsolicited bulk messages.</li>
        <li>Probing, scraping, rate-limit evasion or any attempt to access another store&apos;s data.</li>
        <li>Uploading malware, or content that breaks the law or someone&apos;s privacy.</li>
        <li>Opening new accounts to avoid a suspension.</li>
      </UL>

      <H2>3. What a store must publish</H2>
      <UL>
        <li>Real contact details a customer can reach.</li>
        <li>Delivery areas, delivery time and charges.</li>
        <li>A return and refund policy that matches what you actually do.</li>
        <li>Accurate product descriptions, prices and stock.</li>
      </UL>

      <H2>4. What we may do</H2>
      <P>
        If we believe a store breaks this policy we may, depending on how serious it is: ask you to fix it, hide the
        affected listings, pause new orders, suspend the store, or close the account. We will tell you why and give
        you a chance to respond, unless the issue is urgent — for example fraud in progress or a legal order.
      </P>
      <P>
        Repeated or serious violations can end the account without a refund, and we may report illegal activity to the
        authorities.
      </P>

      <H2>5. Reporting a store</H2>
      <P>
        Email <a href={`mailto:${d.email}`} className="text-brand-700 underline">{d.email}</a> with the store address and what you saw. Include a link or screenshot if you can.
        Reports about illegal goods, fraud or a safety risk are looked at first.
      </P>
      <P>
        <strong>{legalNameText(d)}</strong> · <strong>{legalAddressText(d)}</strong> ·{' '}
        <a href={`mailto:${d.email}`} className="text-brand-700 underline">{d.email}</a>
      </P>
    </LegalPage>
  )
}
