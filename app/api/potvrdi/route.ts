import { NextRequest } from 'next/server'
import { getAdminSupabase } from '@/lib/supabase'
import { obavijestiServis } from '@/lib/notifications'
import { prijavaPoTokenu, istekla } from '@/lib/potvrda'

export const dynamic = 'force-dynamic'

// Relativna adresa radi i iza proxyja; 303 pretvara POST u GET
const idiNa = (location: string) => new Response(null, { status: 303, headers: { Location: location } })

// Samo POST (gumb na /verify): poštanski filtri koji otvaraju linkove ne smiju potvrditi prijavu
export async function POST(request: NextRequest): Promise<Response> {
  const form = await request.formData().catch(() => null)
  const token = String(form?.get('token') ?? '')
  const natrag = `/verify?token=${encodeURIComponent(token)}`

  const supabase = getAdminSupabase()
  const prijava = token ? await prijavaPoTokenu(supabase, token) : null

  // /verify sam prikazuje poruku za nevažeći, iskorišten ili istekao link
  if (!prijava || prijava.verified_at !== null || istekla(prijava.created_at)) return idiNa(natrag)

  // Token ostaje zapisan da ponovni klik prepoznamo; uvjet na verified_at sprječava dvostruko slanje
  const { data: updated, error } = await supabase
    .from('klijentske_prijave')
    .update({ verified_at: new Date().toISOString(), status: 'nova' })
    .eq('id', prijava.id)
    .is('verified_at', null)
    .select('id')

  if (error) {
    console.error('Verify update error:', error)
    return idiNa(`${natrag}&greska=1`)
  }
  if (!updated?.length) return idiNa('/success?verified=repeat')

  const obavijesten = await obavijestiServis(supabase, prijava)
  return idiNa(obavijesten ? '/success?verified=true' : '/success?obavijest=ne')
}
