'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { productApi, categoryApi } from '@/lib/api'
import type { Product, Category, ProductVariant } from '@/lib/types'
import { formatPrice } from '@/lib/format'
import { useLang } from '@/context/LangContext'

function generateSku(name: string): string {
  const initials = name.trim().split(/\s+/).map(w => w[0]?.toUpperCase() ?? '').join('')
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `${initials || 'PRD'}-${suffix}`
}

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  const { t } = useLang()
  const [product, setProduct] = useState<Product | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveOk, setSaveOk] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', basePrice: '', categoryId: '', isActive: true })

  const emptyVariant = { size: '', stockQuantity: '' }
  const [variantForm, setVariantForm] = useState(emptyVariant)
  const [addingVariant, setAddingVariant] = useState(false)
  const [variantError, setVariantError] = useState('')
  const [updatingStock, setUpdatingStock] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [imageError, setImageError] = useState('')
  const [deletingImage, setDeletingImage] = useState<string | null>(null)
  const [settingPrimary, setSettingPrimary] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)

  // Related products state
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [relatedIds, setRelatedIds] = useState<string[]>([])
  const [relatedSearch, setRelatedSearch] = useState('')
  const [savingRelated, setSavingRelated] = useState(false)
  const [relatedError, setRelatedError] = useState('')
  const [relatedOk, setRelatedOk] = useState(false)

  const load = async () => {
    const [p, cats, all, ids] = await Promise.all([
      productApi.get(id),
      categoryApi.list(),
      productApi.list({ size: 200 }),
      productApi.getRelatedIds(id),
    ])
    setProduct(p)
    setCategories(cats)
    setAllProducts(all.content.filter(pr => pr.id !== id))
    setRelatedIds(ids)
    setForm({ name: p.name, description: p.description, basePrice: String(p.basePrice), categoryId: p.categoryId ?? '', isActive: p.isActive })
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  const set = (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(prev => ({ ...prev, [field]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }))

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError('')
    setSaveOk(false)
    setSaving(true)
    try {
      await productApi.update(id, {
        name: form.name,
        description: form.description,
        basePrice: parseFloat(form.basePrice),
        categoryId: form.categoryId || undefined,
        isActive: form.isActive,
      })
      setSaveOk(true)
      setTimeout(() => setSaveOk(false), 2000)
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : t('admin.editProduct.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const setV = (field: keyof typeof emptyVariant) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setVariantForm(prev => ({ ...prev, [field]: e.target.value }))

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault()
    setVariantError('')
    setAddingVariant(true)
    try {
      await productApi.createVariant(id, {
        sku: generateSku(product?.name ?? 'PRD'),
        size: variantForm.size,
        color: 'Default',
        stockQuantity: parseInt(variantForm.stockQuantity) || 0,
        priceOverride: null,
      })
      setVariantForm(emptyVariant)
      await load()
    } catch (err: unknown) {
      setVariantError(err instanceof Error ? err.message : t('admin.editProduct.variantFailed'))
    } finally {
      setAddingVariant(false)
    }
  }

  const handleStockChange = async (variant: ProductVariant, newQty: number) => {
    if (newQty < 0) return
    setUpdatingStock(variant.id)
    try {
      await productApi.updateStock(variant.id, newQty)
      await load()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : t('admin.editProduct.stockFailed'))
    } finally {
      setUpdatingStock(null)
    }
  }

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setImageError('')
    setUploadingImages(true)
    try {
      await productApi.uploadImages(id, Array.from(files))
      await load()
    } catch (err: unknown) {
      setImageError(err instanceof Error ? err.message : t('admin.editProduct.uploadFailed'))
    } finally {
      setUploadingImages(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDeleteImage = async (imageId: string) => {
    if (!confirm(t('admin.editProduct.confirmDeleteImage'))) return
    setDeletingImage(imageId)
    try {
      await productApi.deleteImage(imageId)
      await load()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : t('admin.editProduct.deleteFailed'))
    } finally {
      setDeletingImage(null)
    }
  }

  const handleSaveRelated = async () => {
    setRelatedError('')
    setRelatedOk(false)
    setSavingRelated(true)
    try {
      await productApi.setRelated(id, relatedIds)
      setRelatedOk(true)
      setTimeout(() => setRelatedOk(false), 2000)
    } catch (err: unknown) {
      setRelatedError(err instanceof Error ? err.message : t('admin.editProduct.relatedFailed'))
    } finally {
      setSavingRelated(false)
    }
  }

  const handleSetPrimary = async (imageId: string) => {
    setSettingPrimary(imageId)
    try {
      await productApi.setImagePrimary(imageId)
      await load()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : t('admin.editProduct.setPrimaryFailed'))
    } finally {
      setSettingPrimary(null)
    }
  }

  if (loading) return <div className="animate-pulse text-gray-400 text-sm">{t('admin.editProduct.loading')}</div>
  if (!product) return <div className="text-red-500">{t('admin.editProduct.notFound')}</div>

  return (
    <div className="max-w-2xl space-y-8">
      <div className="flex items-center gap-3">
        <Link href="/admin/products" className="text-sm text-gray-400 hover:text-gray-700">{t('admin.editProduct.back')}</Link>
        <h1 className="text-xl font-bold text-gray-900 truncate">{product.name}</h1>
      </div>

      {/* Product form */}
      <form onSubmit={handleSave} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <h2 className="text-sm font-semibold text-gray-700">{t('admin.editProduct.details')}</h2>

        {saveError && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{saveError}</div>}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.editProduct.name')}</label>
          <input required value={form.name} onChange={set('name')}
            className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.editProduct.description')}</label>
          <textarea required value={form.description} onChange={set('description')} rows={3}
            className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.editProduct.basePrice')}</label>
            <input required type="number" min="0" step="0.01" value={form.basePrice} onChange={set('basePrice')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.editProduct.category')}</label>
            <select value={form.categoryId} onChange={set('categoryId')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black">
              <option value="">{t('admin.editProduct.noCategory')}</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.isActive}
            onChange={e => setForm(prev => ({ ...prev, isActive: e.target.checked }))}
            className="rounded border-gray-300" />
          <span className="text-sm text-gray-700">{t('admin.editProduct.activeLabel')}</span>
        </label>

        <button type="submit" disabled={saving}
          className={`w-full py-3 rounded-xl font-medium text-sm transition-colors
            ${saveOk ? 'bg-green-600 text-white' : 'bg-black text-white hover:bg-gray-800 disabled:opacity-50'}`}>
          {saving ? t('admin.editProduct.saving') : saveOk ? t('admin.editProduct.saved') : t('admin.editProduct.save')}
        </button>
      </form>

      {/* Sizes & Stock */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-1">{t('admin.editProduct.sizesStock')}</h2>
        <p className="text-xs text-gray-400 mb-4">{t('admin.editProduct.sizesHint')}</p>

        {product.variants.length > 0 && (
          <div className="mb-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">{t('admin.editProduct.colSize')}</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">{t('admin.editProduct.colStock')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {product.variants.map(v => (
                  <tr key={v.id}>
                    <td className="px-3 py-2 text-gray-700">{v.size}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleStockChange(v, v.stockQuantity - 1)} disabled={updatingStock === v.id}
                          className="w-6 h-6 flex items-center justify-center rounded border border-gray-200 hover:bg-gray-50 text-lg leading-none disabled:opacity-40">−</button>
                        <span className="w-10 text-center text-sm font-medium">
                          {updatingStock === v.id ? '…' : v.stockQuantity}
                        </span>
                        <button onClick={() => handleStockChange(v, v.stockQuantity + 1)} disabled={updatingStock === v.id}
                          className="w-6 h-6 flex items-center justify-center rounded border border-gray-200 hover:bg-gray-50 text-lg leading-none disabled:opacity-40">+</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={handleAddVariant} className="border-t border-gray-100 pt-5 space-y-3">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('admin.editProduct.addSizeTitle')}</h3>

          {variantError && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{variantError}</div>}

          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">{t('admin.editProduct.size')}</label>
              <input required value={variantForm.size} onChange={setV('size')} placeholder={t('admin.editProduct.sizePlaceholder')}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
            </div>
            <div className="w-28">
              <label className="block text-xs font-medium text-gray-600 mb-1">{t('admin.editProduct.stock')}</label>
              <input required type="number" min="0" value={variantForm.stockQuantity} onChange={setV('stockQuantity')} placeholder="0"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
            </div>
            <button type="submit" disabled={addingVariant}
              className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-black disabled:opacity-50 whitespace-nowrap">
              {addingVariant ? t('admin.editProduct.adding') : t('admin.editProduct.addVariant')}
            </button>
          </div>
        </form>
      </div>

      {/* Images */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">
          {t('admin.editProduct.images')} <span className="text-gray-400 font-normal">({product.images.length})</span>
        </h2>

        {imageError && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{imageError}</div>
        )}

        {product.images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
            {product.images.map(img => (
              <div key={img.id} className="relative group rounded-lg overflow-hidden border border-gray-200 aspect-square bg-gray-50">
                <img src={img.url} alt={img.altText || product.name} className="w-full h-full object-cover" />
                {img.isPrimary && (
                  <span className="absolute top-1.5 left-1.5 bg-black text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
                    {t('admin.newProduct.primary')}
                  </span>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  {!img.isPrimary && (
                    <button onClick={() => handleSetPrimary(img.id)} disabled={settingPrimary === img.id}
                      className="bg-white text-gray-900 text-xs font-medium px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-50">
                      {settingPrimary === img.id ? '…' : t('admin.editProduct.setPrimary')}
                    </button>
                  )}
                  <button onClick={() => handleDeleteImage(img.id)} disabled={deletingImage === img.id}
                    className="bg-red-500 text-white text-xs font-medium px-2 py-1 rounded hover:bg-red-600 disabled:opacity-50">
                    {deletingImage === img.id ? '…' : t('admin.editProduct.deleteImage')}
                  </button>
                </div>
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
          onDrop={e => { e.preventDefault(); setDragOver(false); handleUploadImages(e.dataTransfer.files) }}
        >
          <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden"
            onChange={e => handleUploadImages(e.target.files)} />
          {uploadingImages ? (
            <p className="text-sm text-gray-500">{t('admin.editProduct.uploading')}</p>
          ) : (
            <>
              <svg className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M12 16v-8m0 0l-3 3m3-3l3 3M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1" />
              </svg>
              <p className="text-sm text-gray-500">
                <span className="font-medium text-gray-700">{t('admin.editProduct.clickToUpload')}</span> {t('admin.editProduct.dragDrop')}
              </p>
              <p className="text-xs text-gray-400 mt-1">{t('admin.editProduct.uploadHint')}</p>
            </>
          )}
        </div>
      </div>
      {/* Related products */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-gray-700">{t('admin.editProduct.relatedTitle')}</h2>
          <p className="text-xs text-gray-400 mt-1">{t('admin.editProduct.relatedHint')}</p>
        </div>

        {relatedError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{relatedError}</div>
        )}

        {/* Search + add */}
        <input
          type="text"
          placeholder={t('admin.editProduct.relatedSearch')}
          value={relatedSearch}
          onChange={e => setRelatedSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
        />

        {/* Filtered product list */}
        {relatedSearch.trim() && (
          <div className="border border-gray-100 rounded-lg overflow-hidden divide-y divide-gray-100 max-h-52 overflow-y-auto">
            {allProducts
              .filter(p =>
                p.name.toLowerCase().includes(relatedSearch.toLowerCase()) &&
                !relatedIds.includes(p.id)
              )
              .slice(0, 8)
              .map(p => {
                const img = p.images.find(i => i.isPrimary) ?? p.images[0]
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setRelatedIds(prev => [...prev, p.id]); setRelatedSearch('') }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left"
                  >
                    {img ? (
                      <img src={img.url} alt={p.name} className="w-8 h-8 rounded object-cover flex-shrink-0 bg-gray-100" />
                    ) : (
                      <div className="w-8 h-8 rounded bg-gray-100 flex-shrink-0" />
                    )}
                    <span className="text-sm text-gray-800 flex-1 truncate">{p.name}</span>
                    <span className="text-xs text-gray-400">{formatPrice(p.basePrice)}</span>
                  </button>
                )
              })}
          </div>
        )}

        {/* Selected related products */}
        {relatedIds.length === 0 ? (
          <p className="text-xs text-gray-400">{t('admin.editProduct.relatedNone')}</p>
        ) : (
          <div className="space-y-2">
            {relatedIds.map(rid => {
              const p = allProducts.find(pr => pr.id === rid)
              if (!p) return null
              const img = p.images.find(i => i.isPrimary) ?? p.images[0]
              return (
                <div key={rid} className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2">
                  {img ? (
                    <img src={img.url} alt={p.name} className="w-8 h-8 rounded object-cover flex-shrink-0 bg-gray-100" />
                  ) : (
                    <div className="w-8 h-8 rounded bg-gray-100 flex-shrink-0" />
                  )}
                  <span className="text-sm text-gray-800 flex-1 truncate">{p.name}</span>
                  <span className="text-xs text-gray-400 mr-2">{formatPrice(p.basePrice)}</span>
                  <button
                    type="button"
                    onClick={() => setRelatedIds(prev => prev.filter(i => i !== rid))}
                    className="text-gray-400 hover:text-red-500 text-lg leading-none"
                  >×</button>
                </div>
              )
            })}
          </div>
        )}

        <button
          type="button"
          onClick={handleSaveRelated}
          disabled={savingRelated}
          className={`w-full py-2.5 rounded-xl font-medium text-sm transition-colors
            ${relatedOk ? 'bg-green-600 text-white' : 'bg-black text-white hover:bg-gray-800 disabled:opacity-50'}`}
        >
          {savingRelated ? t('admin.editProduct.relatedSaving') : relatedOk ? t('admin.editProduct.relatedSaved') : t('admin.editProduct.relatedSave')}
        </button>
      </div>
    </div>
  )
}
