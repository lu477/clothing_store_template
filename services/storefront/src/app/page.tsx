'use client'

import { useEffect, useState, useCallback } from 'react'
import { productApi, categoryApi } from '@/lib/api'
import type { Product, Category } from '@/lib/types'
import ProductCard from '@/components/ProductCard'
import { useLang } from '@/context/LangContext'

export default function HomePage() {
  const { t } = useLang()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(console.error)
  }, [])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const data = await productApi.list({
        search: search || undefined,
        categorySlug: selectedCategory || undefined,
        page,
        size: 12,
      })
      setProducts(data.content)
      setTotalPages(data.totalPages)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [search, selectedCategory, page])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const handleSearch = (v: string) => { setSearch(v); setPage(0) }
  const handleCategory = (v: string) => { setSelectedCategory(v); setPage(0) }

  return (
    <div>
      {/* Filters */}
      <div className="mb-8 flex flex-col sm:flex-row gap-4">
        <input
          type="search"
          placeholder={t('home.search')}
          value={search}
          onChange={e => handleSearch(e.target.value)}
          className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
        />
        <select
          value={selectedCategory}
          onChange={e => handleCategory(e.target.value)}
          className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black"
        >
          <option value="">{t('home.allCategories')}</option>
          {categories.map(c => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl bg-gray-100 animate-pulse h-72" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-24 text-gray-400">{t('home.noProducts')}</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex justify-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50"
          >
            {t('home.previous')}
          </button>
          <span className="px-4 py-2 text-sm text-gray-600">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50"
          >
            {t('home.next')}
          </button>
        </div>
      )}
    </div>
  )
}
