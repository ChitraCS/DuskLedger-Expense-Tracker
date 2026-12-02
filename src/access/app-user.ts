import type { Access } from 'payload'

export const isAppUser = (user: { collection?: string } | null | undefined) =>
  user?.collection === 'users'

export const isAdmin = (user: { collection?: string } | null | undefined) =>
  user?.collection === 'admins'

export const appUserOnly: Access = ({ req }) => isAppUser(req.user)

export const ownDocumentsOnly: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { owner: { equals: req.user!.id } }
}

export const ownProfileOnly: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { id: { equals: req.user!.id } }
}

// Read-only: admins can see everything, app users only their own documents
export const readOwnOrAdmin: Access = ({ req }) => {
  if (isAdmin(req.user)) return true
  return ownDocumentsOnly({ req } as Parameters<Access>[0])
}

// Read-only: admins can see all profiles, app users only their own
export const readProfileOrAdmin: Access = ({ req }) => {
  if (isAdmin(req.user)) return true
  return ownProfileOnly({ req } as Parameters<Access>[0])
}