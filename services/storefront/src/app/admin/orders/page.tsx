'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState, useCallback } from 'react'
import { orderApi } from '@/lib/api'
import { formatPrice } from '@/lib/format'
import type { Order } from '@/lib/types'
import { useLang } from '@/context/LangContext'

const STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

const STATUS_STYLES: Record<string, string> = {
  PENDING:    'bg-yellow-100 text-yellow-700',
  CONFIRMED:  'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-purple-100 text-purple-700',
  SHIPPED:    'bg-indigo-100 text-indigo-700',
  DELIVERED:  'bg-green-100 text-green-700',
  CANCELLED:  'bg-red-100 text-red-700',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sr-RS', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function AdminOrdersPage() {
  const { t } = useLang()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const load = useCallback(async (p = page, s = statusFilter) => {
    setLoading(true)
    try {
      const data = await orderApi.adminList({ status: s || undefined, page: p, size: 20 })
      setOrders(data.content)
      setTotalPages(data.totalPages)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { load() }, [load])

  const handleFilterChange = (s: string) => {
    setStatusFilter(s)
    setPage(0)
    load(0, s)
  }

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    setUpdating(orderId)
    try {
      const updated = await orderApi.updateStatus(orderId, newStatus)
      setOrders(prev => prev.map(o => o.id === orderId ? updated : o))
    } catch (e) {
      alert(e instanceof Error ? e.message : t('admin.orders.updateFailed'))
    } finally {
      setUpdating(null)
    }
  }

  // Next actions per status, using translation keys
  const getActions = (status: string) => {
    const map: Record<string, { labelKey: string; status: string; style: string }[]> = {
      PENDING:    [
        { labelKey: 'admin.orders.actionConfirm',   status: 'CONFIRMED',  style: 'bg-blue-600 hover:bg-blue-700 text-white' },
        { labelKey: 'admin.orders.actionCancel',    status: 'CANCELLED',  style: 'bg-red-100 hover:bg-red-200 text-red-700' },
      ],
      CONFIRMED:  [
        { labelKey: 'admin.orders.actionProcessing', status: 'PROCESSING', style: 'bg-purple-600 hover:bg-purple-700 text-white' },
        { labelKey: 'admin.orders.actionCancel',     status: 'CANCELLED',  style: 'bg-red-100 hover:bg-red-200 text-red-700' },
      ],
      PROCESSING: [
        { labelKey: 'admin.orders.actionShipped',   status: 'SHIPPED',   style: 'bg-indigo-600 hover:bg-indigo-700 text-white' },
        { labelKey: 'admin.orders.actionCancel',    status: 'CANCELLED', style: 'bg-red-100 hover:bg-red-200 text-red-700' },
      ],
      SHIPPED:    [
        { labelKey: 'admin.orders.actionDelivered', status: 'DELIVERED', style: 'bg-green-600 hover:bg-green-700 text-white' },
      ],
      DELIVERED:  [],
      CANCELLED:  [],
    }
    return map[status] ?? []
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">{t('admin.orders.title')}</h1>
        <select
          value={statusFilter}
          onChange={e => handleFilterChange(e.target.value)}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black"
        >
          <option value="">{t('admin.orders.allStatuses')}</option>
          {STATUSES.map(s => (
            <option key={s} value={s}>{t(`admin.orders.${s}`)}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 text-gray-400">{t('admin.orders.noOrders')}</div>
      ) : (
        <div className="space-y-2">
          {orders.map(order => {
            const actions = getActions(order.status)
            const isExpanded = expanded === order.id

            return (
              <div key={order.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div
                  className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpanded(isExpanded ? null : order.id)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 font-mono">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDate(order.createdAt)}</p>
                  </div>

                  <div className="hidden sm:block min-w-0 w-48">
                    <p className="text-sm text-gray-700 truncate">{order.customerEmail}</p>
                  </div>

                  <div className="w-28 text-right">
                    <p className="text-sm font-semibold text-gray-900">{formatPrice(order.totalAmount)}</p>
                    <p className="text-xs text-gray-400">{order.items.length}</p>
                  </div>

                  <span className={`flex-shrink-0 text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_STYLES[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {t(`admin.orders.${order.status}`)}
                  </span>

                  <div className="flex-shrink-0 flex gap-2" onClick={e => e.stopPropagation()}>
                    {actions.map(action => (
                      <button
                        key={action.status}
                        onClick={() => handleStatusUpdate(order.id, action.status)}
                        disabled={updating === order.id}
                        className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 ${action.style}`}
                      >
                        {updating === order.id ? '…' : t(action.labelKey)}
                      </button>
                    ))}
                  </div>

                  <svg
                    className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-100 px-5 py-4 bg-gray-50 space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{t('admin.orders.colItems')}</p>
                      <div className="space-y-1.5">
                        {order.items.map(item => (
                          <div key={item.id} className="flex justify-between text-sm">
                            <span className="text-gray-700">
                              {item.productName}
                              <span className="text-gray-400 ml-1">({item.size} / {item.color})</span>
                              <span className="text-gray-400"> × {item.quantity}</span>
                            </span>
                            <span className="font-medium text-gray-900">{formatPrice(item.unitPrice * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {order.shippingAddress && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{t('admin.orders.shipTo')}</p>
                        <p className="text-sm text-gray-700 whitespace-pre-line">{order.shippingAddress}</p>
                      </div>
                    )}

                    {order.notes && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{t('admin.orders.notes')}</p>
                        <p className="text-sm text-gray-700">{order.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <button onClick={() => setPage(p => p - 1)} disabled={page === 0}
            className="px-4 py-2 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
            {t('admin.orders.previous')}
          </button>
          <span className="px-4 py-2 text-sm text-gray-500">{page + 1} / {totalPages}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages - 1}
            className="px-4 py-2 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
            {t('admin.orders.next')}
          </button>
        </div>
      )}
    </div>
  )
}
