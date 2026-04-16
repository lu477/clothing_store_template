'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { CartItem } from '@/lib/types'

interface CartContextType {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (variantId: string) => void
  updateQuantity: (variantId: string, quantity: number) => void
  clearCart: () => void
  totalItems: number
  totalPrice: number
}

const CartContext = createContext<CartContextType | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])

  useEffect(() => {
    const saved = localStorage.getItem('cart')
    if (saved) setItems(JSON.parse(saved))
  }, [])

  const persist = (next: CartItem[]) => {
    setItems(next)
    localStorage.setItem('cart', JSON.stringify(next))
  }

  const addItem = (item: CartItem) => {
    setItems(prev => {
      const existing = prev.find(i => i.variantId === item.variantId)
      const next = existing
        ? prev.map(i => i.variantId === item.variantId
            ? { ...i, quantity: i.quantity + item.quantity }
            : i)
        : [...prev, item]
      localStorage.setItem('cart', JSON.stringify(next))
      return next
    })
  }

  const removeItem = (variantId: string) =>
    persist(items.filter(i => i.variantId !== variantId))

  const updateQuantity = (variantId: string, quantity: number) => {
    if (quantity < 1) { removeItem(variantId); return }
    persist(items.map(i => i.variantId === variantId ? { ...i, quantity } : i))
  }

  const clearCart = () => persist([])

  const totalItems = items.reduce((s, i) => s + i.quantity, 0)
  const totalPrice = items.reduce((s, i) => s + i.price * i.quantity, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, totalPrice }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
