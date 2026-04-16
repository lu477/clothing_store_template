'use client'

import Link from 'next/link'
import { useCart } from '@/context/CartContext'
import { formatPrice } from '@/lib/format'
import { useLang } from '@/context/LangContext'

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice } = useCart()
  const { t } = useLang()

  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <p className="text-gray-400 text-lg mb-6">{t('cart.empty')}</p>
        <Link href="/" className="bg-black text-white px-6 py-3 rounded-xl text-sm hover:bg-gray-800">
          {t('cart.browse')}
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">{t('cart.title')}</h1>

      <div className="space-y-4">
        {items.map(item => (
          <div key={item.variantId} className="flex items-center gap-4 bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
            <div className="w-16 h-16 rounded-lg bg-gray-100 flex-shrink-0 flex items-center justify-center text-xs text-gray-400">
              {item.size}
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{item.productName}</p>
              <p className="text-sm text-gray-500">{item.color} · {item.size} · {item.sku}</p>
              <p className="text-sm font-semibold text-gray-900 mt-1">{formatPrice(item.price)}</p>
            </div>

            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                className="px-3 py-2 hover:bg-gray-50 text-lg leading-none"
              >−</button>
              <span className="px-3 py-2 text-sm font-medium">{item.quantity}</span>
              <button
                onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                className="px-3 py-2 hover:bg-gray-50 text-lg leading-none"
              >+</button>
            </div>

            <div className="text-right min-w-[72px]">
              <p className="font-semibold text-gray-900">{formatPrice(item.price * item.quantity)}</p>
              <button
                onClick={() => removeItem(item.variantId)}
                className="text-xs text-red-400 hover:text-red-600 mt-1"
              >
                {t('cart.remove')}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>{t('cart.subtotal')}</span>
          <span>{formatPrice(totalPrice)}</span>
        </div>
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>{t('cart.shipping')}</span>
          <span className="text-gray-400">—</span>
        </div>
        <p className="text-xs text-gray-400 mb-4">{t('cart.shippingNote')}</p>
        <div className="border-t border-gray-100 pt-4 flex justify-between font-bold text-gray-900">
          <span>{t('cart.total')}</span>
          <span>{formatPrice(totalPrice)}</span>
        </div>

        <Link
          href="/checkout"
          className="mt-6 block w-full text-center bg-black text-white py-3 rounded-xl font-medium text-sm hover:bg-gray-800 transition-colors"
        >
          {t('cart.checkout')}
        </Link>
      </div>
    </div>
  )
}
