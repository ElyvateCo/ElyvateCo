// Single source for the jelly role names, hero subtitles and role colors.
export type HeroRole = {
  name: string
  subtitle: string
  bg: string
  fg: string
}

export const HERO_ROLES: HeroRole[] = [
  {
    name: 'Shopkeeper',
    subtitle: 'Add your products, set prices and manage orders from one simple dashboard — no coding, no headaches.',
    bg: 'rgb(var(--color-brand-200))',
    fg: 'rgb(var(--color-brand-900))',
  },
  {
    name: 'Rider',
    subtitle: 'Riders get clear delivery tasks, customers track their orders, and you stay in control of every shipment from one dashboard.',
    bg: 'rgb(var(--color-brand-300))',
    fg: 'rgb(var(--color-brand-800))',
  },
  {
    name: 'Cashier',
    subtitle: 'Take payments the local way — Cash on Delivery, bKash and Nagad — and see every transaction in one place.',
    bg: 'rgb(var(--color-brand-200))',
    fg: 'rgb(var(--color-brand-900))',
  },
  {
    name: 'Marketer',
    subtitle: 'Share your store link, run offers and bring customers from Facebook into a real checkout — all from one dashboard.',
    bg: 'rgb(var(--color-brand-300))',
    fg: 'rgb(var(--color-brand-800))',
  },
  {
    name: 'Just Jelly',
    subtitle: 'Turn your Facebook page into a real online store. Add your products, take orders and manage everything from one simple dashboard — no coding, no headaches.',
    bg: 'rgb(var(--color-surface-0))',
    fg: 'rgb(var(--color-ink-secondary))',
  },
]

export const DEFAULT_HERO_ROLE = 4
