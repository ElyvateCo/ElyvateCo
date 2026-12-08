import { supabaseAdmin } from './supabase'

// Order emails are sent after the order is already saved, so a failure must
// never fail the checkout — but it also must not vanish into a console log
// nobody reads. Every failure is stored in error_logs with an `[email]`
// prefix; /rafiixr counts those and the merchant sees them in Admin → Errors.
export async function logEmailFailure(
  context: string,
  err: unknown,
  storeId?: string | null,
): Promise<void> {
  const message = err instanceof Error ? err.message : String(err)
  try {
    await supabaseAdmin().from('error_logs').insert({
      message: `[email] ${context}: ${message}`.slice(0, 2000),
      stack: err instanceof Error ? (err.stack ?? null)?.slice(0, 5000) : null,
      url: 'email',
      store_id: storeId ?? null,
    })
  } catch {
    // Logging is best effort — never throw from here.
  }
}
