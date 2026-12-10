'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/icons'
import { useStore } from '@/components/store-provider'

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { cartCount } = useStore()
  const links = [
    ['Shop', '/shop'],
    ['New', '/shop?sort=newest'],
    ['Collections', '/shop?category=hoodies'],
    ['About', '/about'],
    ['Contact', '/contact'],
  ]
  return (
    <>
      <div className="bg-black px-4 py-2 text-center text-[10px] font-semibold uppercase tracking-[.22em] text-white">
        Free nationwide shipping on orders over ₱3,000
      </div>
      <header className="sticky top-0 z-50 border-b border-black/10 bg-[#f7f7f3]/95 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between px-4 md:px-8">
          <button className="md:hidden" aria-label="Open menu" onClick={() => setOpen(!open)}>
            <Icon name="menu" className="h-6 w-6" />
          </button>
          <Link href="/" className="text-[25px] font-black tracking-[-.08em]">
            OFFGRID
          </Link>
          <nav className="hidden items-center gap-8 text-[11px] font-bold uppercase tracking-[.16em] md:flex">
            {links.map(([label, href]) => (
              <Link key={label} href={href} className="transition-opacity hover:opacity-50">
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/shop" aria-label="Search">
              <Icon name="search" className="hidden h-5 w-5 sm:block" />
            </Link>
            <Link href="/profile" aria-label="Customer account">
              <Icon name="user" className="h-5 w-5" />
            </Link>
            <Link href="/cart" aria-label={`Cart with ${cartCount} items`} className="relative">
              <Icon name="bag" className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-black px-1 text-[9px] text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
        {open && (
          <nav className="grid gap-5 border-t border-black/10 bg-[#f7f7f3] px-5 py-6 text-sm font-bold uppercase tracking-widest md:hidden">
            {links.map(([label, href]) => (
              <Link key={label} href={href} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
          </nav>
        )}
      </header>
    </>
  )
}
