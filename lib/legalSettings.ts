import { supabaseAdmin } from '@/lib/supabase'
import { DEFAULT_LEGAL, sanitizeLegal, type LegalDetails } from '@/lib/legalDefaults'

// Re-export the pure helpers so server code can import everything from here.
export * from '@/lib/legalDefaults'

// Always read fresh: after the owner saves, every legal page shows the new
// details on the next page load.
export async function loadLegalDetails(): Promise<LegalDetails> {
  let details = DEFAULT_LEGAL
  try {
    const { data } = await supabaseAdmin().from('platform_settings').select('value').eq('key', 'legal_details').maybeSingle()
    if (data?.value) {
      const v = data.value as Partial<LegalDetails>
      details = sanitizeLegal(v, { ...DEFAULT_LEGAL, updated: typeof v.updated === 'string' ? v.updated : null })
    }
  } catch { /* use defaults */ }
  return details
}
