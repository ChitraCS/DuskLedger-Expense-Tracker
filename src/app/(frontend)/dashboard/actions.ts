'use server'

import config from '@payload-config'
import { getPayload } from 'payload'
import { EXPENSE_CATEGORIES } from '@/collections/Expenses'
import { appAuth } from '@/lib/app-auth'

export type ExpenseView = {
  id: string | number
  date: string
  description: string
  category: (typeof EXPENSE_CATEGORIES)[number]
  amount: number
}

export type MutationResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string }

const validMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
const validDate = (value: string) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)

async function authenticatedContext() {
  const user = await appAuth.currentUser()
  if (!user) return null
  return { user, payload: await getPayload({ config }) }
}

export async function createExpense(input: {
  date: string
  description: string
  category: string
  amount: number
}): Promise<MutationResult<ExpenseView>> {
  const context = await authenticatedContext()
  if (!context) return { success: false, error: 'Your session has expired. Please sign in again.' }

  const description = input.description.trim()
  const amount = Number(input.amount)
  if (!validDate(input.date)) return { success: false, error: 'Choose a valid date.' }
  if (!description || description.length > 120) return { success: false, error: 'Enter a description under 120 characters.' }
  if (!EXPENSE_CATEGORIES.includes(input.category as (typeof EXPENSE_CATEGORIES)[number])) {
    return { success: false, error: 'Choose a valid category.' }
  }
  if (!Number.isFinite(amount) || amount < 1 || amount > 100_000_000) {
    return { success: false, error: 'Enter an amount between ₹1 and ₹10,00,00,000.' }
  }

  try {
    const expense = await context.payload.create({
      collection: 'expenses',
      data: {
        owner: context.user.id,
        date: `${input.date}T12:00:00.000Z`,
        description,
        category: input.category as (typeof EXPENSE_CATEGORIES)[number],
        amount,
      },
      user: context.user,
      overrideAccess: false,
    })
    return {
      success: true,
      data: {
        id: expense.id,
        date: expense.date.slice(0, 10),
        description: expense.description,
        category: expense.category,
        amount: expense.amount,
      },
    }
  } catch {
    return { success: false, error: 'Could not save this expense. Please try again.' }
  }
}

export async function updateExpenseAmount(
  id: string | number,
  rawAmount: number,
): Promise<MutationResult<{ amount: number }>> {
  const context = await authenticatedContext()
  if (!context) return { success: false, error: 'Your session has expired. Please sign in again.' }

  const amount = Number(rawAmount)
  if (!Number.isFinite(amount) || amount < 1 || amount > 100_000_000) {
    return { success: false, error: 'Enter a valid amount.' }
  }

  try {
    const expense = await context.payload.update({
      collection: 'expenses',
      id,
      data: { amount },
      user: context.user,
      overrideAccess: false,
    })
    return { success: true, data: { amount: expense.amount } }
  } catch {
    return { success: false, error: 'You cannot update this expense.' }
  }
}

export async function deleteExpense(id: string | number): Promise<MutationResult> {
  const context = await authenticatedContext()
  if (!context) return { success: false, error: 'Your session has expired. Please sign in again.' }

  try {
    await context.payload.delete({
      collection: 'expenses',
      id,
      user: context.user,
      overrideAccess: false,
    })
    return { success: true, data: undefined }
  } catch {
    return { success: false, error: 'You cannot delete this expense.' }
  }
}

export async function saveMonthlyBudget(
  month: string,
  rawAmount: number,
): Promise<MutationResult<{ month: string; amount: number }>> {
  const context = await authenticatedContext()
  if (!context) return { success: false, error: 'Your session has expired. Please sign in again.' }

  const amount = Number(rawAmount)
  if (!validMonth(month)) return { success: false, error: 'Choose a valid month.' }
  if (!Number.isFinite(amount) || amount < 0 || amount > 100_000_000) {
    return { success: false, error: 'Enter a valid budget.' }
  }

  try {
    const existing = await context.payload.find({
      collection: 'monthly-budgets',
      where: {
        and: [
          { owner: { equals: context.user.id } },
          { month: { equals: month } },
        ],
      },
      limit: 1,
      depth: 0,
      user: context.user,
      overrideAccess: false,
    })

    if (existing.docs[0]) {
      await context.payload.update({
        collection: 'monthly-budgets',
        id: existing.docs[0].id,
        data: { amount },
        user: context.user,
        overrideAccess: false,
      })
    } else {
      await context.payload.create({
        collection: 'monthly-budgets',
        data: {
          owner: context.user.id,
          ownerMonth: `${context.user.id}:${month}`,
          month,
          amount,
        },
        user: context.user,
        overrideAccess: false,
      })
    }

    return { success: true, data: { month, amount } }
  } catch {
    return { success: false, error: 'Could not save this budget. Please try again.' }
  }
}
