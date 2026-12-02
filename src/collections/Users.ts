import type { CollectionConfig } from 'payload'
import { ownProfileOnly, readProfileOrAdmin } from '@/access/app-user'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    useSessions: false,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    create: () => true,
    read: readProfileOrAdmin,
    update: ownProfileOnly,
    delete: ownProfileOnly,
  },
  admin: {
    hidden: false,
    useAsTitle: 'email',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      maxLength: 80,
    },
  ],
  versions: false,
}
