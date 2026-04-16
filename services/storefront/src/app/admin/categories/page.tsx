'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { categoryApi } from '@/lib/api'
import type { Category } from '@/lib/types'
import { useLang } from '@/context/LangContext'

export default function AdminCategoriesPage() {
  const { t } = useLang()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', slug: '', parentId: '' })
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = () => categoryApi.list().then(setCategories).finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value
    setForm(prev => ({ ...prev, name, slug: name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') }))
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(t('admin.categories.confirmDelete').replace('{name}', name))) return
    setDeleting(id)
    try {
      await categoryApi.delete(id)
      await load()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : t('admin.categories.deleteFailed'))
    } finally {
      setDeleting(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setAdding(true)
    try {
      await categoryApi.create({ name: form.name, slug: form.slug, parentId: form.parentId || undefined })
      setForm({ name: '', slug: '', parentId: '' })
      await load()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('admin.categories.createFailed'))
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-xl font-bold text-gray-900 mb-6">{t('admin.categories.title')}</h1>

      {/* Existing */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
        {loading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-8 bg-gray-100 rounded animate-pulse" />)}
          </div>
        ) : categories.length === 0 ? (
          <p className="p-6 text-center text-gray-400 text-sm">{t('admin.categories.noCategories')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.categories.colName')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.categories.colSlug')}</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{t('admin.categories.colParent')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{c.name}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{c.slug}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">
                    {c.parentId ? categories.find(p => p.id === c.parentId)?.name ?? c.parentId : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(c.id, c.name)}
                      disabled={deleting === c.id}
                      className="text-red-500 hover:text-red-700 text-xs disabled:opacity-40"
                    >
                      {deleting === c.id ? '…' : t('admin.categories.delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">{t('admin.categories.newTitle')}</h2>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.categories.name')}</label>
          <input required value={form.name} onChange={handleNameChange}
            className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.categories.slug')}</label>
          <input required value={form.slug}
            onChange={e => setForm(prev => ({ ...prev, slug: e.target.value }))}
            className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-black" />
          <p className="mt-1 text-xs text-gray-400">{t('admin.categories.slugHint')}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin.categories.parent')} <span className="text-gray-400 font-normal">{t('admin.categories.optional')}</span>
          </label>
          <select value={form.parentId} onChange={e => setForm(prev => ({ ...prev, parentId: e.target.value }))}
            className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black">
            <option value="">{t('admin.categories.noneTopLevel')}</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <button type="submit" disabled={adding}
          className="w-full bg-black text-white py-3 rounded-xl font-medium text-sm hover:bg-gray-800 disabled:opacity-50 transition-colors">
          {adding ? t('admin.categories.creating') : t('admin.categories.create')}
        </button>
      </form>
    </div>
  )
}
