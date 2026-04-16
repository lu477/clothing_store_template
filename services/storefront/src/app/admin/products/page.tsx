'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { productApi } from '@/lib/api'
import type { Product } from '@/lib/types'
import { formatPrice } from '@/lib/format'
import { useLang } from '@/context/LangContext'

export default function AdminProductsPage() {
  const { t } = useLang()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  const load = async (p = 0) => {
    setLoading(true)
    try {
      const data = await productApi.list({ page: p, size: 20 })
      setProducts(data.content)
      setTotalPages(data.totalPages)
      setPage(p)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(t('admin.products.confirmDelete').replace('{name}', name))) return
    setDeleting(id)
    try {
      await productApi.delete(id)
      await load(page)
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : t('admin.products.deleteFailed'))
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">{t('admin.products.title')}</h1>
        <Link
          href="/admin/products/new"
          className="bg-black text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800"
        >
          {t('admin.products.newProduct')}
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          {t('admin.products.empty')}{' '}
          <Link href="/admin/products/new" className="text-black underline">{t('admin.products.addOne')}</Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.products.colName')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.products.colCategory')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.products.colPrice')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.products.colVariants')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.products.colStatus')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                  <td className="px-4 py-3 text-gray-500">{p.categoryName ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{formatPrice(p.basePrice)}</td>
                  <td className="px-4 py-3 text-gray-500">{p.variants.length}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {p.isActive ? t('admin.products.active') : t('admin.products.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-3">
                    <Link href={`/admin/products/${p.id}`} className="text-blue-600 hover:underline text-xs">
                      {t('admin.products.edit')}
                    </Link>
                    <button
                      onClick={() => handleDelete(p.id, p.name)}
                      disabled={deleting === p.id}
                      className="text-red-500 hover:underline text-xs disabled:opacity-40"
                    >
                      {deleting === p.id ? '…' : t('admin.products.delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 p-4 border-t border-gray-100">
              <button onClick={() => load(page - 1)} disabled={page === 0}
                className="px-3 py-1 text-xs border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
                {t('admin.products.previous')}
              </button>
              <span className="px-3 py-1 text-xs text-gray-500">{page + 1} / {totalPages}</span>
              <button onClick={() => load(page + 1)} disabled={page === totalPages - 1}
                className="px-3 py-1 text-xs border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
                {t('admin.products.next')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
