interface Props {
  searchParams: Promise<{ verified?: string; obavijest?: string }>
}

export default async function SuccessPage({ searchParams }: Props) {
  const { verified, obavijest } = await searchParams
  const neuspjeh = obavijest === 'ne'
  const [naslov, tekst] = neuspjeh
    ? ['Prijava je spremljena', 'Obavijest servisu nije prošla. Javite se servisu telefonom ili na servisi@logokod.hr.']
    : verified === 'repeat'
    ? ['Prijava je već potvrđena', 'Ne trebate ništa ponavljati.']
    : verified === 'true'
    ? ['Prijava potvrđena!', 'Vaša prijava kvara je potvrđena. Servisni tim je obaviješten i kontaktirat će vas uskoro.']
    : ['Prijava zaprimljena!', 'Vaša prijava kvara je uspješno poslana. Servisni tim je obaviješten i kontaktirat će vas uskoro.']
  const portalUrl = process.env.NEXT_PUBLIC_PORTAL_URL ?? 'https://app.logokod.hr/portal'

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6 text-center">
      {/* Icon */}
      <div className={`w-24 h-24 rounded-full border-2 flex items-center justify-center mb-6 ${neuspjeh ? 'bg-amber-900/30 border-amber-700' : 'bg-green-900/40 border-green-600'}`}>
        <svg className={`w-12 h-12 ${neuspjeh ? 'text-amber-400' : 'text-green-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d={neuspjeh ? 'M12 7v6m0 4h.01' : 'M5 13l4 4L19 7'} />
        </svg>
      </div>

      {/* Naslov */}
      <h1 className="text-2xl font-bold text-white mb-3">
        {naslov}
      </h1>
      <p className="text-zinc-400 max-w-xs leading-relaxed">
        {tekst}
      </p>

      {!neuspjeh && (
        <a
          href={portalUrl}
          className="mt-8 min-h-[56px] px-8 inline-flex items-center bg-amber-700 text-on-accent font-bold text-lg rounded-xl hover:bg-amber-600 transition-colors"
        >
          Pratite prijavu
        </a>
      )}

      {/* Separator */}
      <div className="w-16 h-px bg-zinc-700 my-8" />

      {/* Branding */}
      <p className="text-xs text-zinc-600 uppercase tracking-widest">LOGOKOD d.o.o.</p>
      <p className="text-xs text-zinc-700 mt-1">Inženjering, zastupstva i trgovina</p>
    </div>
  )
}
