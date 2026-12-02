import type { CollectionConfig } from 'payload'
import { appUserOnly, ownDocumentsOnly, readOwnOrAdmin } from '@/access/app-user'

export const MonthlyBudgets: CollectionConfig = {
  slug: 'monthly-budgets',
  access: {
    create: appUserOnly,
    read: readOwnOrAdmin,
    update: ownDocumentsOnly,
    delete: ownDocumentsOnly,
  },
  admin: {
    hidden: false,
    useAsTitle: 'month',
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users' && data?.month) {
          return {
            ...data,
            owner: req.user.id,
            ownerMonth: `${req.user.id}:${data.month}`,
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: {
        update: () => false,
      },
    },
    {
      name: 'month',
      type: 'text',
      required: true,
      index: true,
      validate: (value: unknown) =>
        typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
          ? true
          : 'Use a month in YYYY-MM format.',
      access: {
        update: () => false,
      },
    },
    {
      name: 'ownerMonth',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        hidden: true,
      },
      access: {
        update: () => false,
      },
    },
    {
      name: 'amount',
      type: 'number',
      required: true,
      min: 0,
      max: 100_000_000,
    },
  ],
  versions: false,
}
