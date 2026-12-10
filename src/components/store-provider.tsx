'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { StoreProduct } from '@/lib/store-types'

export type CartItem = {
  product: StoreProduct
  size: string
  color: string
  quantity: number
}

type StoreContextValue = {
  cart: CartItem[]
  addToCart: (item: CartItem) => void
  removeFromCart: (index: number) => void
  updateQuantity: (index: number, quantity: number) => void
  clearCart: () => void
  cartCount: number
}

const StoreContext = createContext<StoreContextValue | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const saved = window.localStorage.getItem('offgrid-cart')
    if (saved) {
      try {
        setCart(JSON.parse(saved))
      } catch {
        window.localStorage.removeItem('offgrid-cart')
      }
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) window.localStorage.setItem('offgrid-cart', JSON.stringify(cart))
  }, [cart, ready])

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      addToCart: (item) =>
        setCart((current) => {
          const index = current.findIndex(
            (entry) =>
              entry.product.id === item.product.id &&
              entry.size === item.size &&
              entry.color === item.color,
          )
          if (index < 0) return [...current, item]
          return current.map((entry, itemIndex) =>
            itemIndex === index ? { ...entry, quantity: entry.quantity + item.quantity } : entry,
          )
        }),
      removeFromCart: (index) =>
        setCart((current) => current.filter((_, itemIndex) => itemIndex !== index)),
      updateQuantity: (index, quantity) =>
        setCart((current) =>
          current.map((item, itemIndex) =>
            itemIndex === index ? { ...item, quantity: Math.max(1, quantity) } : item,
          ),
        ),
      clearCart: () => setCart([]),
      cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    }),
    [cart],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
