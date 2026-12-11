import { redirect } from 'next/navigation'
import { getAdminSupabase } from '@/lib/supabase'
import { prijavaPoTokenu, istekla } from '@/lib/potvrda'

interface Props {
  searchParams: Promise<{ token?: string; greska?: string }>
}

// ─── Error UI ─────────────────────────────────────────────────────────────────

function VerifyErrorUI({ message }: { message: string }) {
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
        href="/prijava"
        className="inline-block bg-amber-700 text-on-accent font-semibold px-6 py-3 rounded-xl hover:bg-amber-600 transition-colors"
      >
        Podnesite novu prijavu
      </a>
      <div className="w-16 h-px bg-zinc-700 my-8" />
      <p className="text-xs text-zinc-600 uppercase tracking-widest">LOGOKOD d.o.o.</p>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function VerifyPage({ searchParams }: Props) {
  const { token, greska } = await searchParams

  if (!token) {
    return <VerifyErrorUI message="Nevažeći link za potvrdu." />
  }

  const prijava = await prijavaPoTokenu(getAdminSupabase(), token)

  if (!prijava) {
    return <VerifyErrorUI message="Link nije valjan ili je već iskorišten." />
  }

  // Drugi klik na isti link nije greška
  if (prijava.verified_at !== null) {
    redirect('/success?verified=repeat')
  }

  if (istekla(prijava.created_at)) {
    return <VerifyErrorUI message="Link je istekao (vrijedi 24 sata). Molimo podnesite novu prijavu." />
  }

  const uredaj = prijava.serijski_broj
    ? `${prijava.tip_sistema ?? 'Uređaj'} · S/N: ${prijava.serijski_broj}`
    : prijava.uredaj_opis_rucno

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6 py-8 text-center">
      <h1 className="text-2xl font-bold text-white mb-3">Još jedan korak</h1>
      <p className="text-amber-400 font-semibold max-w-xs leading-relaxed mb-6">Prijava još nije poslana servisu.</p>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-4 w-full max-w-xs text-left text-sm text-zinc-300 break-words mb-6">
        {uredaj && <p className="text-white font-semibold">{uredaj}</p>}
        <p className="mt-1">{prijava.ime_operatera} {prijava.prezime_operatera}</p>
        {prijava.opis_problema && <p className="mt-2 text-zinc-400">{prijava.opis_problema}</p>}
      </div>

      {greska && <p role="alert" className="text-red-400 text-sm max-w-xs mb-4">Potvrda nije uspjela. Pokušajte ponovo.</p>}

      <form action="/api/potvrdi" method="post" className="w-full max-w-xs">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="w-full min-h-[64px] bg-amber-700 text-on-accent font-bold text-xl rounded-xl hover:bg-amber-600 transition-colors">
          Potvrdi prijavu
        </button>
      </form>

      <a
        href={prijava.serijski_broj ? `/prijava?sn=${encodeURIComponent(prijava.serijski_broj)}` : '/prijava'}
        className="mt-3 min-h-[48px] inline-flex items-center text-sm text-amber-400 underline"
      >
        Nešto nije točno? Podnesite novu prijavu
      </a>

      <p className="text-xs text-zinc-500 max-w-xs mt-4">Ako niste podnijeli ovu prijavu, samo zatvorite stranicu.</p>
    </div>
  )
}
