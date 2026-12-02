'use client'

import { useState } from 'react'

export function AuthPanel({ initialMode = 'login', error = null }: { initialMode?: 'login' | 'signup'; error?: string | null }) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const [pending, setPending] = useState(false)

  return (
    <div className="w-full max-w-md rounded-[28px] border border-white/60 bg-white/90 p-2 shadow-[0_24px_80px_rgba(64,82,105,0.18)] backdrop-blur">
      <div className="grid grid-cols-2 rounded-[20px] bg-[#efeee9] p-1.5">
        <button
          type="button"
          onClick={() => setMode('login')}
          className={`rounded-2xl px-4 py-3 text-sm font-semibold transition ${mode === 'login' ? 'bg-white text-[#20211f] shadow-sm' : 'text-[#737468]'}`}
        >
          Log in
        </button>
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={`rounded-2xl px-4 py-3 text-sm font-semibold transition ${mode === 'signup' ? 'bg-white text-[#20211f] shadow-sm' : 'text-[#737468]'}`}
        >
          Create account
        </button>
      </div>

      <div className="px-6 pb-7 pt-8 sm:px-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#868978]">
          {mode === 'login' ? 'Welcome back' : 'Start your ledger'}
        </p>
        <h2 className="font-display text-3xl font-bold tracking-[-0.035em] text-[#20211f]">
          {mode === 'login' ? 'Log in to Duskledger' : 'Create your account'}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#737468]">
          {mode === 'login'
            ? 'Your expenses, budgets and reports are waiting.'
            : 'Your private space for expenses, budgets and monthly insights.'}
        </p>

        <form
          action={mode === 'login' ? '/auth/login' : '/auth/signup'}
          method="post"
          onSubmit={() => setPending(true)}
          className="mt-7 space-y-4"
        >
          {mode === 'signup' && (
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#737468]">
              Name
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={80}
                placeholder="Your name"
                className="mt-2 h-12 w-full rounded-xl border border-[#d9d5cf] bg-white px-4 text-sm font-medium text-[#20211f] outline-none transition placeholder:text-[#868978]/60 focus:border-[#5c6f84] focus:ring-4 focus:ring-[#5c6f84]/10"
              />
            </label>
          )}
          <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#737468]">
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              className="mt-2 h-12 w-full rounded-xl border border-[#d9d5cf] bg-white px-4 text-sm font-medium normal-case tracking-normal text-[#20211f] outline-none transition placeholder:text-[#868978]/60 focus:border-[#5c6f84] focus:ring-4 focus:ring-[#5c6f84]/10"
            />
          </label>
          <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#737468]">
            Password
            <input
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={8}
              placeholder="At least 8 characters"
              className="mt-2 h-12 w-full rounded-xl border border-[#d9d5cf] bg-white px-4 text-sm font-medium normal-case tracking-normal text-[#20211f] outline-none transition placeholder:text-[#868978]/60 focus:border-[#5c6f84] focus:ring-4 focus:ring-[#5c6f84]/10"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-[#d7999b]/15 px-4 py-3 text-sm font-medium text-[#805e47]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#20211f] px-5 text-sm font-semibold text-white transition hover:bg-[#5c6f84] disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? 'Please wait…' : mode === 'login' ? 'Log in securely' : 'Create my account'}
          </button>
        </form>
        <p className="mt-5 text-center text-xs leading-5 text-[#868978]">
          Each account has a private ledger. Other users cannot access your records.
        </p>
      </div>
    </div>
  )
}
