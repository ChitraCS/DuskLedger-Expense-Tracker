import config from '@payload-config'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { appAuth } from '@/lib/app-auth'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const user = await appAuth.currentUser()
  if (!user) redirect('/')

  const payload = await getPayload({ config })
  const [expensesResult, budgetsResult] = await Promise.all([
    payload.find({
      collection: 'expenses',
      where: { owner: { equals: user.id } },
      sort: '-date',
      limit: 500,
      depth: 0,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'monthly-budgets',
      where: { owner: { equals: user.id } },
      limit: 120,
      depth: 0,
      user,
      overrideAccess: false,
    }),
  ])

  const expenses = expensesResult.docs.map((expense) => ({
    id: expense.id,
    date: expense.date.slice(0, 10),
    description: expense.description,
    category: expense.category,
    amount: expense.amount,
  }))
  const budgets = Object.fromEntries(budgetsResult.docs.map((budget) => [budget.month, budget.amount]))

  return (
    <DashboardClient
      initialExpenses={expenses}
      initialBudgets={budgets}
      userName={user.name}
      email={user.email}
    />
  )
}
