import { redirect } from 'next/navigation'
import { AuthPanel } from './auth-panel'
import { appAuth } from '@/lib/app-auth'

function WalletIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]">
      <path d="M3.5 7.5h17v11h-17z" />
      <path d="M5 7.5V5.8c0-1 .8-1.8 1.8-1.8H18v3.5M15.5 12h5v3h-5a1.5 1.5 0 0 1 0-3Z" />
    </svg>
  )
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; error?: string }>
}) {
  const user = await appAuth.currentUser()
  if (user) redirect('/dashboard')
  const params = await searchParams
  const initialMode = params.mode === 'signup' ? 'signup' : 'login'

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#efeee9] text-[#20211f]">
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(237,176,161,0.22),transparent_36%,rgba(92,111,132,0.12))]" />
      <div className="absolute -bottom-52 -left-40 h-[520px] w-[520px] rounded-full bg-[#868978]/15 blur-3xl" />
      <div className="absolute -right-52 -top-48 h-[560px] w-[560px] rounded-full bg-[#d7999b]/20 blur-3xl" />

      <div className="relative mx-auto grid min-h-screen w-[min(1180px,calc(100%-40px))] items-center gap-14 py-10 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="max-w-2xl">
          <div className="mb-16 inline-flex items-center gap-3 font-display text-xl font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#20211f] text-white">
              <WalletIcon />
            </span>
            Duskledger
          </div>
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-[#5c6f84]">Private money tracking</p>
          <h1 className="font-display text-[clamp(3.3rem,7vw,6.4rem)] font-bold leading-[0.9] tracking-[-0.065em]">
            Your money.
            <br />
            <span className="text-[#5c6f84]">Your ledger.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-[#737468]">
            Track expenses, shape monthly budgets and understand where your money goes—all in a private account that belongs only to you.
          </p>
          <div className="mt-10 grid max-w-xl grid-cols-3 gap-3">
            {[
              ['10', 'Categories'],
              ['12M', 'Overview'],
              ['100%', 'Private'],
            ].map(([value, label]) => (
              <div key={label} className="border-l border-[#b0896a]/60 pl-4">
                <strong className="font-display text-xl">{value}</strong>
                <span className="mt-1 block text-xs text-[#868978]">{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="flex justify-center lg:justify-end">
          <AuthPanel initialMode={initialMode} error={params.error ?? null} />
        </section>
      </div>
    </main>
  )
}
