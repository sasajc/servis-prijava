import { redirect } from 'next/navigation'
import { getAdminSupabase } from '@/lib/supabase'
import { obavijestiServis, PRIJAVA_COLUMNS } from '@/lib/notifications'
import type { PrijavaRed } from '@/lib/notifications'

interface Props {
  searchParams: Promise<{ token?: string }>
}

// ─── Error UI ─────────────────────────────────────────────────────────────────

function VerifyErrorUI({
  message,
  linkHref = '/prijava',
  linkLabel = 'Podnesite novu prijavu',
}: {
  message: string
  linkHref?: string
  linkLabel?: string
}) {
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6 text-center">
      <div className="w-20 h-20 rounded-full bg-red-900/40 border-2 border-red-700 flex items-center justify-center mb-6">
        <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
      <h1 className="text-xl font-bold text-white mb-3">Greška pri potvrdi</h1>
      <p className="text-zinc-400 max-w-xs leading-relaxed mb-8">{message}</p>
      <a
        href={linkHref}
        className="inline-block bg-amber-700 text-on-accent font-semibold px-6 py-3 rounded-xl hover:bg-amber-600 transition-colors"
      >
        {linkLabel}
      </a>
      <div className="w-16 h-px bg-zinc-700 my-8" />
      <p className="text-xs text-zinc-600 uppercase tracking-widest">LOGOKOD d.o.o.</p>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function VerifyPage({ searchParams }: Props) {
  const { token } = await searchParams

  if (!token) {
    return <VerifyErrorUI message="Nevažeći link za potvrdu." />
  }

  const adminSupabase = getAdminSupabase()

  const { data } = await adminSupabase
    .from('klijentske_prijave')
    .select(PRIJAVA_COLUMNS)
    .eq('verification_token', token)
    .maybeSingle()
  const prijava = data as unknown as (PrijavaRed & { verified_at: string | null }) | null

  if (!prijava) {
    return <VerifyErrorUI message="Link nije valjan ili je već iskorišten." />
  }

  // Drugi klik na isti link nije greška
  if (prijava.verified_at !== null) {
    redirect('/success?verified=repeat')
  }

  // Provjera 24h isteka
  const createdAt = new Date(prijava.created_at)
  const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000)
  if (new Date() > expiresAt) {
    return (
      <VerifyErrorUI
        message="Link je istekao (vrijedi 24 sata). Molimo podnesite novu prijavu."
        linkHref="/prijava"
        linkLabel="Podnesite novu prijavu"
      />
    )
  }

  // Token ostaje zapisan da ponovni klik prepoznamo; uvjet na verified_at sprječava dvostruko slanje
  const { data: updated, error: updateError } = await adminSupabase
    .from('klijentske_prijave')
    .update({ verified_at: new Date().toISOString(), status: 'nova' })
    .eq('id', prijava.id)
    .is('verified_at', null)
    .select('id')

  if (updateError) {
    console.error('Verify update error:', updateError)
    return <VerifyErrorUI message="Greška pri potvrdi. Pokušajte ponovo klikom na link iz e-maila." />
  }
  if (!updated?.length) {
    redirect('/success?verified=repeat')
  }

  const obavijesten = await obavijestiServis(adminSupabase, prijava)

  redirect(obavijesten ? '/success?verified=true' : '/success?obavijest=ne')
}
