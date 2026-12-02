import type { CollectionConfig } from 'payload'
import { appUserOnly, ownDocumentsOnly, readOwnOrAdmin } from '@/access/app-user'

export const EXPENSE_CATEGORIES = [
  'Food',
  'Rent',
  'Transport',
  'Shopping',
  'Bills',
  'Health',
  'Fun',
  'Subscriptions',
  'Savings',
  'Other',
] as const

export const Expenses: CollectionConfig = {
  slug: 'expenses',
  access: {
    create: appUserOnly,
    read: readOwnOrAdmin,
    update: ownDocumentsOnly,
    delete: ownDocumentsOnly,
  },
  admin: {
    hidden: false,
    useAsTitle: 'description',
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          return { ...data, owner: req.user.id }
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
      name: 'date',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'dd MMM yyyy',
        },
      },
    },
    {
      name: 'description',
      type: 'text',
      required: true,
      maxLength: 120,
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: EXPENSE_CATEGORIES.map((category) => ({ label: category, value: category })),
    },
    {
      name: 'amount',
      type: 'number',
      required: true,
      min: 1,
      max: 100_000_000,
    },
  ],
  indexes: [
    {
      fields: ['owner', 'date'],
    },
  ],
  versions: false,
}
