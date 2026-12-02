'use client'

import { FormEvent, useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  createExpense,
  deleteExpense,
  saveMonthlyBudget,
  updateExpenseAmount,
  type ExpenseView,
} from './actions'

type Category = ExpenseView['category']
type SortKey = 'description' | 'category' | 'date' | 'amount'
type SortDirection = 'asc' | 'desc'

const CATEGORY_COLORS: Record<Category, string> = {
  Food: '#868978',
  Rent: '#B0896A',
  Transport: '#EDB0A1',
  Shopping: '#D7999B',
  Bills: '#5C6F84',
  Health: '#626557',
  Fun: '#805E47',
  Subscriptions: '#B87767',
  Savings: '#A6676B',
  Other: '#405269',
}
const CATEGORIES = Object.keys(CATEGORY_COLORS) as Category[]

const pad = (value: number) => String(value).padStart(2, '0')
const monthKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
const dateKey = (date: Date) => `${monthKey(date)}-${pad(date.getDate())}`
const money = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
const compactMoney = (amount: number) => (amount >= 1000 ? `₹${Math.round(amount / 1000)}k` : `₹${amount}`)

function shiftMonth(value: string, count: number) {
  const [year, month] = value.split('-').map(Number)
  return monthKey(new Date(year, month - 1 + count, 1))
}

function monthLabel(value: string, short = false) {
  const [year, month] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('en-IN', {
    month: short ? 'short' : 'long',
    year: short ? undefined : 'numeric',
  }).format(new Date(year, month - 1, 1))
}

function Icon({ name, className = 'h-[19px] w-[19px]' }: { name: 'wallet' | 'calendar' | 'trash' | 'plus' | 'download'; className?: string }) {
  const paths = {
    wallet: <><path d="M3.5 7.5h17v11h-17z" /><path d="M5 7.5V5.8c0-1 .8-1.8 1.8-1.8H18v3.5M15.5 12h5v3h-5a1.5 1.5 0 0 1 0-3Z" /></>,
    calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M8 3v4M16 3v4M3.5 9h17" /></>,
    trash: <><path d="M4 7h16M9 3h6l1 4M7 7l1 14h8l1-14M10 11v6M14 11v6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    download: <><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></>,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={`${className} fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]`}>{paths[name]}</svg>
}

export function DashboardClient({
  initialExpenses,
  initialBudgets,
  userName,
  email,
}: {
  initialExpenses: ExpenseView[]
  initialBudgets: Record<string, number>
  userName: string
  email: string
}) {
  const router = useRouter()
  const [expenses, setExpenses] = useState(initialExpenses)
  const [budgets, setBudgets] = useState(initialBudgets)
  const [viewMonth, setViewMonth] = useState(monthKey(new Date()))
  const [showForm, setShowForm] = useState(false)
  const [budgetDraft, setBudgetDraft] = useState(String(initialBudgets[monthKey(new Date())] ?? 0))
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'date', direction: 'desc' })
  const [overviewMonths, setOverviewMonths] = useState<3 | 6 | 9 | 12>(6)
  const [hoveredCategory, setHoveredCategory] = useState<Category | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => setExpenses(initialExpenses), [initialExpenses])
  useEffect(() => setBudgets(initialBudgets), [initialBudgets])

  const currentBudget = budgets[viewMonth] ?? 0
  useEffect(() => setBudgetDraft(String(currentBudget)), [currentBudget, viewMonth])

  const currentExpenses = useMemo(() => {
    const monthExpenses = expenses.filter((expense) => expense.date.startsWith(viewMonth))
    return [...monthExpenses].sort((a, b) => {
      const comparison = sort.key === 'amount'
        ? a.amount - b.amount
        : String(a[sort.key]).localeCompare(String(b[sort.key]), 'en', { sensitivity: 'base' })
      return sort.direction === 'asc' ? comparison : -comparison
    })
  }, [expenses, sort, viewMonth])

  const visibleExpenses = hoveredCategory
    ? currentExpenses.filter((expense) => expense.category === hoveredCategory)
    : currentExpenses
  const total = currentExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const remaining = currentBudget - total
  const dayNumber = viewMonth === monthKey(new Date())
    ? new Date().getDate()
    : new Date(Number(viewMonth.slice(0, 4)), Number(viewMonth.slice(5, 7)), 0).getDate()
  const categoryTotals = CATEGORIES.map((name) => ({
    name,
    value: currentExpenses.filter((expense) => expense.category === name).reduce((sum, expense) => sum + expense.amount, 0),
  })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value)
  const overviewEnd = monthKey(new Date())
  const overview = Array.from({ length: overviewMonths }, (_, index) => shiftMonth(overviewEnd, index - overviewMonths + 1)).map((month) => ({
    month,
    total: expenses.filter((expense) => expense.date.startsWith(month)).reduce((sum, expense) => sum + expense.amount, 0),
  }))
  const maxMonthTotal = Math.max(...overview.map((item) => item.total), 1)
  const overviewNames = { 3: 'Last three months', 6: 'Last six months', 9: 'Last nine months', 12: 'Last twelve months' }

  function handleAddExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setMessage(null)
    startTransition(async () => {
      const result = await createExpense({
        date: String(data.get('date')),
        description: String(data.get('description')),
        category: String(data.get('category')),
        amount: Number(data.get('amount')),
      })
      if (!result.success) return setMessage(result.error)
      setExpenses((current) => [result.data, ...current])
      setViewMonth(result.data.date.slice(0, 7))
      setShowForm(false)
      form.reset()
      router.refresh()
    })
  }

  function handleBudgetSave() {
    setMessage(null)
    startTransition(async () => {
      const result = await saveMonthlyBudget(viewMonth, Number(budgetDraft))
      if (!result.success) return setMessage(result.error)
      setBudgets((current) => ({ ...current, [result.data.month]: result.data.amount }))
      router.refresh()
    })
  }

  function handleAmountUpdate(expense: ExpenseView, value: string) {
    if (Number(value) === expense.amount) return
    setMessage(null)
    startTransition(async () => {
      const result = await updateExpenseAmount(expense.id, Number(value))
      if (!result.success) return setMessage(result.error)
      setExpenses((current) => current.map((item) => item.id === expense.id ? { ...item, amount: result.data.amount } : item))
      router.refresh()
    })
  }

  function handleDelete(expense: ExpenseView) {
    setMessage(null)
    startTransition(async () => {
      const result = await deleteExpense(expense.id)
      if (!result.success) return setMessage(result.error)
      setExpenses((current) => current.filter((item) => item.id !== expense.id))
      router.refresh()
    })
  }

  function changeSort(key: SortKey) {
    setSort((current) => current.key === key
      ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
      : { key, direction: key === 'date' ? 'desc' : 'asc' })
  }

  function sortLabel(key: SortKey) {
    if (sort.key !== key) return '↕'
    if (key === 'date') return sort.direction === 'desc' ? 'Latest' : 'Oldest'
    if (key === 'amount') return sort.direction === 'asc' ? 'Low–high' : 'High–low'
    return sort.direction === 'asc' ? 'A–Z' : 'Z–A'
  }

  function changeOverviewRange(direction: -1 | 1) {
    const ranges = [3, 6, 9, 12] as const
    const currentIndex = ranges.indexOf(overviewMonths)
    setOverviewMonths(ranges[(currentIndex + direction + ranges.length) % ranges.length])
  }

  function exportCsv() {
    const rows = [['Date', 'Description', 'Category', 'Amount'], ...visibleExpenses.map((expense) => [expense.date, expense.description, expense.category, String(expense.amount)])]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    link.download = `expenses-${viewMonth}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const donutBackground = categoryTotals.length
    ? `conic-gradient(${categoryTotals.reduce<string[]>((segments, item, index) => {
      const start = categoryTotals.slice(0, index).reduce((sum, current) => sum + current.value, 0) / total * 100
      const end = start + item.value / total * 100
      return [...segments, `${CATEGORY_COLORS[item.name]} ${start}% ${end}%`]
    }, []).join(',')})`
    : '#efeee9'

  return (
    <main className="min-h-screen bg-[#efeee9] px-3 py-4 text-[#20211f] sm:px-5 sm:py-7">
      <div className="mx-auto max-w-[1180px]">
        <header className="mb-7 grid grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#20211f] text-white"><Icon name="wallet" /></span>
            <div>
              <strong className="font-display text-xl">Duskledger</strong>
              <span className="block max-w-[150px] truncate text-[10px] text-[#868978]">{email}</span>
            </div>
          </div>
          <div className="col-span-2 row-start-2 flex w-full items-center justify-between rounded-[13px] border border-[#d9d5cf] bg-white/75 p-1 lg:col-span-1 lg:row-start-auto lg:w-auto">
            <button type="button" onClick={() => setViewMonth(shiftMonth(viewMonth, -1))} className="h-9 w-9 rounded-lg text-xl hover:bg-[#e8e5df]" aria-label="Previous month">‹</button>
            <span className="flex min-w-[168px] items-center justify-center gap-2 text-sm font-semibold"><Icon name="calendar" className="h-4 w-4" />{monthLabel(viewMonth)}</span>
            <button type="button" onClick={() => setViewMonth(shiftMonth(viewMonth, 1))} className="h-9 w-9 rounded-lg text-xl hover:bg-[#e8e5df]" aria-label="Next month">›</button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <form action="/auth/logout" method="post">
              <button type="submit" className="rounded-xl px-3 py-2.5 text-xs font-semibold text-[#737468] hover:bg-white">Log out</button>
            </form>
            <button type="button" onClick={() => setShowForm((value) => !value)} className="flex items-center gap-2 rounded-xl bg-[#20211f] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5c6f84]">
              <Icon name="plus" className="h-4 w-4" /> Add expense
            </button>
          </div>
        </header>

        <div className="mb-4 flex min-h-5 items-center justify-between gap-3">
          <p className="text-xs text-[#737468]">Hello, <strong className="text-[#20211f]">{userName}</strong>. Your ledger is private to this account.</p>
          {isPending && <span className="text-xs font-semibold text-[#5c6f84]">Saving…</span>}
        </div>
        {message && <p role="alert" className="mb-4 rounded-xl border border-[#d7999b]/40 bg-[#d7999b]/15 px-4 py-3 text-sm font-medium text-[#805e47]">{message}</p>}

        {showForm && (
          <section className="mb-[18px] grid gap-6 rounded-[17px] border border-[#cec7bf] bg-[#e8e5df] p-5 lg:grid-cols-[190px_1fr]">
            <div><p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#737468]">New transaction</p><h2 className="font-display text-2xl font-bold">Add an expense</h2></div>
            <form onSubmit={handleAddExpense} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[.85fr_1.4fr_1fr_.8fr_auto]">
              {[
                ['Date', <input key="date" name="date" type="date" defaultValue={dateKey(new Date())} required />],
                ['Description', <input key="description" name="description" placeholder="What was it for?" maxLength={120} required />],
              ].map(([label, input]) => (
                <label key={String(label)} className="text-[10px] font-bold uppercase tracking-[.08em] text-[#737468]">{label}<span className="mt-1.5 block [&>input]:h-11 [&>input]:w-full [&>input]:rounded-lg [&>input]:border [&>input]:border-[#d4cec7] [&>input]:bg-white [&>input]:px-3 [&>input]:text-sm [&>input]:font-normal [&>input]:normal-case [&>input]:tracking-normal">{input}</span></label>
              ))}
              <label className="text-[10px] font-bold uppercase tracking-[.08em] text-[#737468]">Category<select name="category" className="mt-1.5 h-11 w-full rounded-lg border border-[#d4cec7] bg-white px-3 text-sm font-normal normal-case tracking-normal">{CATEGORIES.map((name) => <option key={name}>{name}</option>)}</select></label>
              <label className="text-[10px] font-bold uppercase tracking-[.08em] text-[#737468]">Amount<input name="amount" type="number" min="1" max="100000000" step="1" placeholder="₹ 0" required className="mt-1.5 h-11 w-full rounded-lg border border-[#d4cec7] bg-white px-3 text-sm font-normal normal-case tracking-normal" /></label>
              <button disabled={isPending} className="h-11 rounded-lg bg-[#20211f] px-4 text-sm font-semibold text-white hover:bg-[#5c6f84] disabled:opacity-50">Save expense</button>
            </form>
          </section>
        )}

        <section className="grid min-h-[292px] overflow-hidden rounded-[22px] bg-[#5c6f84] text-white shadow-[0_14px_36px_rgba(64,82,105,.2)] lg:grid-cols-[1.35fr_1fr]">
          <div className="bg-[linear-gradient(135deg,rgba(237,176,161,.22),transparent_52%)] px-7 py-9 sm:px-12 sm:py-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#e3e6e9]">Spent in {monthLabel(viewMonth, true)}</p>
            <h1 className="font-display mt-1 text-[clamp(3rem,7vw,4.5rem)] font-bold leading-none tracking-[-0.055em]">{money(total)}</h1>
            <p className={`mt-3 text-sm ${remaining < 0 && currentBudget > 0 ? 'text-[#edb0a1]' : 'text-[#e1e4e7]'}`}>
              {currentBudget > 0
                ? `${remaining >= 0 ? `${money(remaining)} left` : `${money(Math.abs(remaining))} over`} of your ${money(currentBudget)} budget`
                : `No budget set for ${monthLabel(viewMonth)}`}
            </p>
            <div className="mt-7 h-1.5 max-w-[460px] overflow-hidden rounded-full bg-white/15">
              <span className="block h-full rounded-full bg-[#edb0a1]" style={{ width: `${currentBudget > 0 ? Math.min((total / currentBudget) * 100, 100) : 0}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-2 bg-[#4b5d71]">
            {[
              [money(total / Math.max(dayNumber, 1)), 'Average per day'],
              [String(currentExpenses.length), 'Transactions'],
              [categoryTotals[0]?.name ?? '—', 'Biggest category'],
              [currentBudget > 0 ? `${Math.round((total / currentBudget) * 100)}%` : '—', 'Budget used'],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col justify-center border-b border-r border-white/10 px-5 py-7 sm:px-7">
                <strong className="font-display text-xl">{value}</strong><span className="mt-1 text-xs text-[#d6dce1]">{label}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-[18px] grid gap-[18px] lg:grid-cols-[1.12fr_.88fr]">
          <section className="rounded-[18px] border border-[#d9d5cf] bg-white p-5 sm:p-7">
            <div className="flex justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#737468]">Breakdown</p><h2 className="font-display text-[22px] font-bold">Where the money went</h2></div>
              <span className="text-xs text-[#737468]">{monthLabel(viewMonth, true)}</span>
            </div>
            {categoryTotals.length ? (
              <div className="grid min-h-[248px] items-center gap-7 pt-6 sm:grid-cols-[190px_1fr]">
                <div className="relative mx-auto grid h-[164px] w-[164px] place-items-center rounded-full" style={{ background: donutBackground }}>
                  <div className="absolute inset-[29px] grid place-items-center rounded-full bg-white text-center">
                    <span><strong className="font-display block text-2xl">{categoryTotals.length}</strong><small className="text-[10px] text-[#737468]">categories</small></span>
                  </div>
                </div>
                <div>
                  {categoryTotals.map((item) => (
                    <div key={item.name} tabIndex={0} onMouseEnter={() => setHoveredCategory(item.name)} onMouseLeave={() => setHoveredCategory(null)} onFocus={() => setHoveredCategory(item.name)} onBlur={() => setHoveredCategory(null)} className="grid min-h-10 grid-cols-[12px_1fr_40px_80px] items-center gap-2 rounded-lg border-b border-[#eeeae5] px-2 text-xs outline-none hover:bg-[#f1efeb] focus:bg-[#f1efeb]">
                      <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLORS[item.name] }} />
                      <span>{item.name}</span><span className="text-[#737468]">{Math.round((item.value / total) * 100)}%</span><strong className="text-right">{money(item.value)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : <p className="py-20 text-center text-sm text-[#737468]">No spending recorded for this month.</p>}
          </section>

          <section className="rounded-[18px] border border-[#d9d5cf] bg-white p-5 sm:p-7">
            <div className="flex justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#737468]">Overview</p><h2 className="font-display text-[22px] font-bold">{overviewNames[overviewMonths]}</h2></div>
              <div className="flex flex-col items-end gap-1.5">
                <strong className="text-xs">{money(overview.reduce((sum, item) => sum + item.total, 0))}</strong>
                <div className="flex items-center gap-1 text-[9px] font-bold text-[#737468]">
                  <button onClick={() => changeOverviewRange(-1)} className="h-5 w-5 rounded-md border border-[#d9d5cf] bg-white text-sm hover:border-[#5c6f84]" aria-label="Shorter overview">‹</button>
                  <span className="min-w-6 text-center">{overviewMonths}M</span>
                  <button onClick={() => changeOverviewRange(1)} className="h-5 w-5 rounded-md border border-[#d9d5cf] bg-white text-sm hover:border-[#5c6f84]" aria-label="Longer overview">›</button>
                </div>
              </div>
            </div>
            <div className={`flex h-[238px] items-stretch pt-6 ${overviewMonths >= 9 ? 'gap-1.5' : 'gap-3'}`}>
              {overview.map((item) => (
                <button key={item.month} onClick={() => setViewMonth(item.month)} className="group grid min-w-0 flex-1 grid-rows-[20px_1fr_22px] bg-transparent p-0 text-center text-[10px] text-[#868978]" aria-label={`Open expenses for ${monthLabel(item.month)}`}>
                  <span className="truncate font-semibold text-[#20211f] opacity-0 group-hover:opacity-100">{compactMoney(item.total)}</span>
                  <span className="flex items-end overflow-hidden rounded-md bg-[#efede9]">
                    <i className={`block w-full rounded-t-md not-italic transition-[height] ${item.month === viewMonth ? 'bg-[#5c6f84]' : 'bg-[#d7999b] group-hover:bg-[#5c6f84]'}`} style={{ height: `${Math.max((item.total / maxMonthTotal) * 100, 4)}%` }} />
                  </span>
                  <span className={`truncate pt-2 ${item.month === viewMonth ? 'font-bold text-[#20211f]' : ''}`}>{monthLabel(item.month, true)}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-[18px] overflow-hidden rounded-[18px] border border-[#d9d5cf] bg-white">
          <div className="flex items-start justify-between gap-4 px-5 py-5 sm:px-7">
            <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#737468]">Activity · {monthLabel(viewMonth, true)}</p><h2 className="font-display text-[22px] font-bold">{hoveredCategory ? `${hoveredCategory} expenses` : 'Recent expenses'}</h2></div>
            <button onClick={exportCsv} disabled={!visibleExpenses.length} className="flex items-center gap-1.5 py-2 text-xs font-semibold text-[#5c6f84] disabled:opacity-40"><Icon name="download" className="h-4 w-4" />Export CSV</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse">
              <thead><tr>{(['description', 'category', 'date', 'amount'] as SortKey[]).map((key) => <th key={key} aria-sort={sort.key === key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'} className={`bg-[#f5f3ef] px-7 py-3 text-left text-[10px] font-semibold uppercase tracking-[.09em] text-[#868978] ${key === 'amount' ? 'text-right' : ''}`}><button onClick={() => changeSort(key)} className={`inline-flex items-center gap-2 rounded-md px-1.5 py-1 ${sort.key === key ? 'text-[#5c6f84]' : ''}`}>{key}<span className="rounded bg-[#e7e5df] px-1.5 py-0.5 text-[8px] normal-case tracking-normal">{sortLabel(key)}</span></button></th>)}<th className="bg-[#f5f3ef] px-7 py-3"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {visibleExpenses.map((expense) => (
                  <tr key={expense.id} className="group border-t border-[#ebe7e2] text-[13px] text-[#6e6f66]">
                    <td className="px-7 py-3.5"><div className="flex items-center gap-3 text-[#20211f]"><span className="grid h-9 w-9 place-items-center rounded-[10px] font-display font-bold" style={{ background: `${CATEGORY_COLORS[expense.category]}20`, color: CATEGORY_COLORS[expense.category] }}>{expense.description.charAt(0)}</span><strong>{expense.description}</strong></div></td>
                    <td className="px-7 py-3.5"><span className="inline-flex items-center gap-2 rounded-full bg-[#f1efeb] px-2.5 py-1 text-[11px]"><i className="h-1.5 w-1.5 rounded-full" style={{ background: CATEGORY_COLORS[expense.category] }} />{expense.category}</span></td>
                    <td className="px-7 py-3.5">{new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${expense.date}T12:00:00`))}</td>
                    <td className="px-7 py-3.5 text-right">
                      {viewMonth <= monthKey(new Date()) ? <label className="ml-auto flex h-8 w-[108px] items-center rounded-lg border border-transparent hover:border-[#d9d5cf] focus-within:border-[#d9d5cf]"><span className="pl-2 text-[#737468]">₹</span><input key={`${expense.id}-${expense.amount}`} type="number" min="1" max="100000000" defaultValue={expense.amount} onBlur={(event) => handleAmountUpdate(expense, event.target.value)} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} className="w-full min-w-0 bg-transparent px-2 text-right font-semibold text-[#20211f] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" aria-label={`Amount for ${expense.description}`} /></label> : <strong className="text-[#20211f]">{money(expense.amount)}</strong>}
                    </td>
                    <td className="px-7 py-3.5"><button disabled={isPending} onClick={() => handleDelete(expense)} className="grid h-8 w-8 place-items-center rounded-lg text-[#868978] opacity-30 hover:bg-[#f5e5e5] hover:text-[#a6676b] group-hover:opacity-100" aria-label={`Delete ${expense.description}`}><Icon name="trash" className="h-4 w-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visibleExpenses.length && <p className="px-6 py-12 text-center text-sm text-[#737468]">{hoveredCategory ? `No ${hoveredCategory.toLowerCase()} expenses in ${monthLabel(viewMonth)}.` : `Nothing here yet. Add your first expense for ${monthLabel(viewMonth)}.`}</p>}
          </div>
        </section>

        <footer className="mt-5 flex flex-wrap items-center gap-6 text-[11px] text-[#737468]">
          <div className="flex items-center gap-2.5"><label htmlFor="budget" className="font-semibold text-[#20211f]">{monthLabel(viewMonth, true)} budget</label><div className="flex h-9 w-[120px] items-center rounded-lg border border-[#d9d5cf] bg-white"><span className="pl-2.5">₹</span><input id="budget" type="number" min="0" max="100000000" value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} onBlur={handleBudgetSave} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} className="w-full min-w-0 bg-transparent px-2 outline-none" /></div></div>
          <p className="flex-1 text-center">Changes save securely to your private account.</p>
        </footer>
      </div>
    </main>
  )
}
