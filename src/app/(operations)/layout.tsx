import type { Metadata } from 'next'
import { Archivo } from 'next/font/google'
import '../(frontend)/styles.css'
import './admin-portal.css'

const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo' })

export const metadata: Metadata = {
  title: 'OFFGRID Operations',
  description: 'Secure OFFGRID retail operations console.',
}

export default function OperationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${archivo.variable} min-h-screen bg-[#f1f1ed] text-[#111] antialiased`}>
        {children}
      </body>
    </html>
  )
}
