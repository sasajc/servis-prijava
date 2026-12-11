import type { SupabaseClient } from '@supabase/supabase-js'
import { PRIJAVA_COLUMNS, type PrijavaRed } from '@/lib/notifications'

export async function prijavaPoTokenu(supabase: SupabaseClient, token: string) {
  const { data } = await supabase
    .from('klijentske_prijave')
    .select(PRIJAVA_COLUMNS)
    .eq('verification_token', token)
    .maybeSingle()
  return data as unknown as (PrijavaRed & { verified_at: string | null }) | null
}

// Link vrijedi 24 sata od podnošenja
export const istekla = (createdAt: string) => Date.now() > new Date(createdAt).getTime() + 24 * 60 * 60 * 1000
