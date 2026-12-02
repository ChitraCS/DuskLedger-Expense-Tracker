import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import './styles.css'

const title = 'Duskledger'
const description = 'Private expense tracking, monthly budgets, and spending insights.'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title,
  description,
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#efeee9] text-[#20211f] antialiased">
        <div id="root" tabIndex={-1}>
          {children}
        </div>
      </body>
    </html>
  )
}
