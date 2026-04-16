'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { productApi, categoryApi } from '@/lib/api'
import type { Category } from '@/lib/types'
import { useLang } from '@/context/LangContext'

function generateSku(name: string): string {
  const initials = name.trim().split(/\s+/).map(w => w[0]?.toUpperCase() ?? '').join('')
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `${initials || 'PRD'}-${suffix}`
}

interface SizeRow { size: string; stock: string }

export default function NewProductPage() {
  const router = useRouter()
  const { t } = useLang()
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState({ name: '', description: '', basePrice: '', categoryId: '' })
  const [sizes, setSizes] = useState<SizeRow[]>([{ size: '', stock: '0' }])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [dragOver, setDragOver] = useState(false)

  useEffect(() => { categoryApi.list().then(setCategories).catch(console.error) }, [])
  useEffect(() => { return () => { previews.forEach(URL.revokeObjectURL) } }, [previews])

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const setSize = (i: number, field: keyof SizeRow) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSizes(prev => prev.map((row, idx) => idx === i ? { ...row, [field]: e.target.value } : row))

  const addSizeRow = () => setSizes(prev => [...prev, { size: '', stock: '0' }])
  const removeSizeRow = (i: number) => setSizes(prev => prev.filter((_, idx) => idx !== i))

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return
    const files = Array.from(fileList)
    setSelectedFiles(prev => {
      const combined = [...prev, ...files]
      setPreviews(combined.map(f => {
        const lower = f.name.toLowerCase()
        return (lower.endsWith('.heic') || lower.endsWith('.heif')) ? '' : URL.createObjectURL(f)
      }))
      return combined
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
    setPreviews(prev => {
      if (prev[index]) URL.revokeObjectURL(prev[index])
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const product = await productApi.create({
        name: form.name,
        description: form.description,
        basePrice: parseFloat(form.basePrice),
        categoryId: form.categoryId || undefined,
      })
      for (const row of sizes) {
        if (!row.size.trim()) continue
        await productApi.createVariant(product.id, {
          sku: generateSku(form.name),
          size: row.size.trim(),
          color: 'Default',
          stockQuantity: parseInt(row.stock) || 0,
          priceOverride: null,
        })
      }
      if (selectedFiles.length > 0) {
        await productApi.uploadImages(product.id, selectedFiles)
      }
      router.push('/admin/products')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('admin.newProduct.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/products" className="text-sm text-gray-400 hover:text-gray-700">{t('admin.newProduct.back')}</Link>
        <h1 className="text-xl font-bold text-gray-900">{t('admin.newProduct.title')}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.newProduct.name')}</label>
            <input required value={form.name} onChange={set('name')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.newProduct.description')}</label>
            <textarea required value={form.description} onChange={set('description')} rows={3}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.newProduct.price')}</label>
            <input required type="number" min="0" step="0.01" value={form.basePrice} onChange={set('basePrice')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin.newProduct.category')} <span className="text-gray-400 font-normal">{t('admin.newProduct.categoryOptional')}</span>
            </label>
            <select value={form.categoryId} onChange={set('categoryId')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black">
              <option value="">{t('admin.newProduct.noCategory')}</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {/* Sizes */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">{t('admin.newProduct.sizesTitle')}</h2>

          {sizes.map((row, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="flex-1">
                {i === 0 && <label className="block text-xs font-medium text-gray-500 mb-1">{t('admin.newProduct.sizeLabel')}</label>}
                <input
                  required
                  value={row.size}
                  onChange={setSize(i, 'size')}
                  placeholder={t('admin.newProduct.sizePlaceholder')}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div className="w-28">
                {i === 0 && <label className="block text-xs font-medium text-gray-500 mb-1">{t('admin.newProduct.stockLabel')}</label>}
                <input
                  type="number" min="0" step="1"
                  value={row.stock}
                  onChange={setSize(i, 'stock')}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              {sizes.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSizeRow(i)}
                  className={`text-gray-400 hover:text-red-500 text-lg leading-none transition-colors ${i === 0 ? 'mt-5' : ''}`}
                >×</button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={addSizeRow}
            className="text-sm text-gray-500 hover:text-black transition-colors"
          >
            {t('admin.newProduct.sizesAdd')}
          </button>
        </div>

        {/* Photos */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">
            {t('admin.newProduct.photos')} <span className="text-gray-400 font-normal">{t('admin.newProduct.photosOptional')}</span>
          </h2>

          {selectedFiles.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mb-4">
              {selectedFiles.map((file, i) => (
                <div key={i} className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                  {previews[i] ? (
                    <img src={previews[i]} alt={file.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2">
                      <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-[10px] text-gray-400 text-center leading-tight truncate w-full px-1">{file.name}</span>
                    </div>
                  )}
                  {i === 0 && (
                    <span className="absolute top-1 left-1 bg-black text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
                      {t('admin.newProduct.primary')}
                    </span>
                  )}
                  <button type="button" onClick={() => removeFile(i)}
                    className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full text-xs leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer
              ${dragOver ? 'border-black bg-gray-50' : 'border-gray-200 hover:border-gray-400'}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
          >
            <input ref={fileInputRef} type="file" multiple accept="image/*,.heic,.heif"
              className="hidden" onChange={e => addFiles(e.target.files)} />
            <svg className="w-7 h-7 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 16v-8m0 0l-3 3m3-3l3 3M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1" />
            </svg>
            <p className="text-sm text-gray-500">
              <span className="font-medium text-gray-700">{t('admin.newProduct.clickToAdd')}</span> {t('admin.newProduct.dragDrop')}
            </p>
            <p className="text-xs text-gray-400 mt-1">{t('admin.newProduct.uploadHint')}</p>
          </div>
        </div>

        <button type="submit" disabled={loading}
          className="w-full bg-black text-white py-3 rounded-xl font-medium text-sm hover:bg-gray-800 disabled:opacity-50 transition-colors">
          {loading ? t('admin.newProduct.creating') : t('admin.newProduct.create')}
        </button>
      </form>
    </div>
  )
}
