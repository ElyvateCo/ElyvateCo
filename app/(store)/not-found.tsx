import Link from 'next/link'

// A page inside a real store that doesn't exist (e.g. a deleted product).
// Rendered inside the store's normal header/footer.
export default function StorePageNotFound() {
  return (
    <div className="section-pad pt-28 pb-20">
      <div className="container-xl max-w-md mx-auto text-center">
        {/* Decorative: the mascot, looking for the missing page. */}
        <img
          src="/mascot/mascot-still.png"
          alt=""
          width={320}
          height={204}
          aria-hidden="true"
          className="w-[148px] h-auto mx-auto mb-4 animate-floaty motion-reduce:animate-none"
        />
        <p className="text-brand-600 text-sm font-medium tracking-widest uppercase mb-2">404</p>
        <h1 className="font-display text-3xl font-semibold mb-3">Page not found</h1>
        <p className="text-ink-secondary mb-6">
          We couldn&apos;t find what you were looking for. It may have been moved or removed.
        </p>
        <Link href="/products" className="btn-primary inline-block">Browse products</Link>
      </div>
    </div>
  )
}
