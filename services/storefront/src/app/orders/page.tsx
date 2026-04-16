'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { orderApi } from '@/lib/api'
import type { Order } from '@/lib/types'
import { useAuth } from '@/context/AuthContext'
import { formatPrice } from '@/lib/format'
import { useLang } from '@/context/LangContext'

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  SHIPPED: 'bg-indigo-100 text-indigo-700',
  DELIVERED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sr-RS', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function OrdersPage() {
  const router = useRouter()
  const { user, isAuthenticated } = useAuth()
  const { t } = useLang()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login')
      return
    }
    orderApi.getByEmail(user!.email)
      .then(setOrders)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [isAuthenticated, user, router])

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">{t('orders.title')}</h1>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">{t('orders.title')}</h1>

      {orders.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-gray-400 mb-6">{t('orders.empty')}</p>
          <Link href="/" className="bg-black text-white px-6 py-3 rounded-xl text-sm hover:bg-gray-800">
            {t('orders.startShopping')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-xs text-gray-400 mb-1">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-sm text-gray-500">{formatDate(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColors[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {t(`orders.${order.status}`) || order.status}
                  </span>
                  <span className="text-lg font-bold text-gray-900">{formatPrice(order.totalAmount)}</span>
                </div>
              </div>

              <div className="mt-4 space-y-1.5">
                {order.items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm text-gray-600">
                    <span>
                      {item.productName}
                      <span className="text-gray-400 ml-1">({item.size} / {item.color})</span>
                      <span className="text-gray-400"> × {item.quantity}</span>
                    </span>
                    <span className="font-medium text-gray-800">{formatPrice(item.unitPrice * item.quantity)}</span>
                  </div>
                ))}
              </div>

              {order.shippingAddress && (
                <p className="mt-3 text-xs text-gray-400">{t('orders.shipsTo')}: {order.shippingAddress}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
