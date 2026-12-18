// Cookies are always host-only (no domain attribute). A login on one store or
// on the platform address never leaks to another store's subdomain, even when
// both are opened on the same root domain.
export function cookieDomainFor(_host: string | null | undefined): string | undefined {
  return undefined
}
