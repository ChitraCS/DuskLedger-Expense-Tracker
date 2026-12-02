# Duskledger

**Your money. Your ledger.**

Duskledger is a private money-tracking web app. Each person gets their own account to log expenses, set monthly budgets, and see where their money goes. Every account has a private ledger, and other users cannot see your records.

The app was prototyped in Figma Make and then moved to a standard, self-hosted stack on Vercel with a PostgreSQL database.

---

## Features

- **Private accounts**: sign up and log in with email and password; each user only sees their own data
- **Expense tracking**: log expenses with a date, description, category, and amount
- **10 categories**: Food, Rent, Transport, Shopping, Bills, Health, Fun, Subscriptions, Savings, Other
- **Monthly budgets**: set budgets and compare them with spending
- **Admin panel**: a Payload admin at `/admin` for managing collections (admins have read-only access to user data)
- **Media storage**: file uploads stored in Vercel Blob

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) with React |
| CMS / backend | Payload CMS |
| Database | PostgreSQL, hosted on Neon |
| File storage | Vercel Blob |
| Styling | Tailwind CSS |
| Hosting | Vercel |
| Package manager | pnpm |

---

## Data model

Payload collections live in `src/collections`:

| Collection | Purpose |
|---|---|
| `Admins` | Staff accounts that can log in to `/admin` |
| `Users` | App users (the people tracking their money) |
| `Expenses` | Each expense: owner, date, description, category, amount |
| `MonthlyBudgets` | Budgets per user per month |
| `Media` | Uploaded files (stored in Vercel Blob) |
| `Folders` | Folder organization for media |
| `Tags` | Tags for organizing content |

### Access rules

Access helpers are in `src/access/app-user.ts`.

- App users can create, read, update, and delete **only their own** documents.
- Admins can **read** all expenses, budgets, and user profiles, but cannot create, update, or delete app-user data.
- Fields such as `owner` cannot be changed after creation.

---

## Getting started (local development)

### Prerequisites

- Node.js (use a current LTS version; check the `engines` field in `package.json` for the supported range)
- pnpm (`npm install -g pnpm`)
- A PostgreSQL database (a free [Neon](https://neon.tech) project works well)

### 1. Clone and install

```bash
git clone https://github.com/ChitraCS/DuskLedger-Expense-Tracker.git
cd DuskLedger-Expense-Tracker
pnpm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
PAYLOAD_SECRET=<a long random string>
DATABASE_URL=<your PostgreSQL connection string>
BLOB_READ_WRITE_TOKEN=<optional locally, required on Vercel>
```

Generate a secret with:

```bash
openssl rand -hex 32
```

For Neon, end the connection string with `?sslmode=verify-full&channel_binding=require`.

> **Never commit `.env`.** It is listed in `.gitignore`.

### 3. Run the app

```bash
pnpm dev
```

- App: <http://localhost:3000>
- Admin panel: <http://localhost:3000/admin>

On first launch, Payload asks you to create the first admin account.

> **Tip:** use a separate database (for example, a separate Neon branch) for local development so test data never mixes with live data.

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `PAYLOAD_SECRET` | Yes | Signs login sessions. Use a different value for each environment. |
| `DATABASE_URL` | Yes | PostgreSQL connection string. |
| `BLOB_READ_WRITE_TOKEN` | On Vercel | Token for the Vercel Blob store used by Media uploads. |

The app throws a clear error at startup if `PAYLOAD_SECRET` or `DATABASE_URL` is missing, or if the Blob token is missing on Vercel.

---

## Useful commands

```bash
pnpm dev                          # start the development server
pnpm build                        # production build (same step Vercel runs)
pnpm payload generate:importmap   # regenerate the Payload admin import map
pnpm payload generate:types       # regenerate payload-types.ts
pnpm exec tsc --noEmit            # type-check without emitting files
```

Run `generate:importmap` and `generate:types` after adding or changing collections, fields, or plugins.

---

## Project structure

```
src/
├── access/            # Reusable access-control rules
├── app/
│   ├── (frontend)/    # The Duskledger app pages
│   └── (payload)/     # Payload admin and API routes
├── collections/       # Payload collection definitions
├── lib/               # Shared helpers
├── payload.config.ts  # Main Payload configuration
└── payload-types.ts   # Generated types (do not edit by hand)
```

---

## Deployment

The app is deployed on **Vercel** with **Neon** (PostgreSQL) and **Vercel Blob**.

1. Push the code to GitHub.
2. Create a Blob store in **Vercel → Storage**.
3. In Vercel, import the GitHub repository.
4. Add the environment variables `PAYLOAD_SECRET`, `DATABASE_URL`, and `BLOB_READ_WRITE_TOKEN` (put the name in **Key** and the secret in **Value**).
5. Deploy. Every push to `main` redeploys automatically.
6. Open `/admin` on the live URL and log in with an admin account.

### Notes

- Vercel's file system is not persistent, which is why uploads go to Vercel Blob.
- File names are case-sensitive on Vercel. Make sure file names match their imports exactly (for example, `Expenses.ts`).
- The Vercel Blob store should be **public** for Payload's upload plugin to serve files. If Media uploads fail, check the store's access setting.

---

## Security notes

- Keep `.env` and all secrets out of Git, screenshots, and chat messages.
- Use a different `PAYLOAD_SECRET` for production than for local development.
- Admins can read all user financial records. Limit who gets an admin account.
- Review the `mcpPlugin` entry in `payload.config.ts` before sharing the site widely, and remove it if you do not use it.
- Before changing the data model on the live site, set up Payload database migrations rather than relying on automatic schema updates.

---

## Background: moving off Figma Make

This project started in Figma Make, which hosted its own Payload database. When it was exported:

- The Figma-specific database adapter was replaced with `@payloadcms/db-postgres`.
- Figma-specific configuration, routes, and generated references were removed.
- Data from the Make-hosted prototype was **not** migrated; the Neon database started empty.

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
