'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { productApi } from '@/lib/api'
import { formatPrice } from '@/lib/format'
import type { Product, ProductVariant } from '@/lib/types'
import { useCart } from '@/context/CartContext'
import { useLang } from '@/context/LangContext'

function gradientFromId(id: string) {
  const colors = [
    'from-rose-100 to-pink-200',
    'from-sky-100 to-blue-200',
    'from-emerald-100 to-green-200',
    'from-amber-100 to-yellow-200',
    'from-violet-100 to-purple-200',
    'from-orange-100 to-red-200',
    'from-teal-100 to-cyan-200',
    'from-indigo-100 to-blue-200',
  ]
  return colors[id.charCodeAt(0) % colors.length]
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { addItem } = useCart()
  const { t } = useLang()

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [activeImage, setActiveImage] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  useEffect(() => {
    productApi.get(id)
      .then(p => {
        setProduct(p)
        if (p.variants.length > 0) setSelectedVariant(p.variants[0])
      })
      .catch(() => router.push('/'))
      .finally(() => setLoading(false))
  }, [id, router])

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="h-96 rounded-2xl bg-gray-100 animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 bg-gray-100 rounded animate-pulse w-3/4" />
          <div className="h-4 bg-gray-100 rounded animate-pulse" />
          <div className="h-4 bg-gray-100 rounded animate-pulse w-5/6" />
        </div>
      </div>
    )
  }

  if (!product) return null

  const price = selectedVariant?.priceOverride ?? product.basePrice

  const handleAddToCart = () => {
    if (!selectedVariant) return
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productName: product.name,
      size: selectedVariant.size,
      color: selectedVariant.color,
      sku: selectedVariant.sku,
      quantity,
      price,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  const sizes = [...new Set(product.variants.map(v => v.size))]
  const colors = [...new Set(product.variants.map(v => v.color))]

  return (
    <div className="max-w-5xl mx-auto">
      <button
        onClick={() => router.back()}
        className="mb-6 text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1"
      >
        {t('product.back')}
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Image gallery */}
        {product.images.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="relative h-96 md:h-[480px] rounded-2xl overflow-hidden bg-gray-100 cursor-zoom-in"
              onClick={() => setLightbox(true)}>
              <img
                src={product.images[activeImage].url}
                alt={product.images[activeImage].altText ?? product.name}
                className="w-full h-full object-cover"
              />
              {product.categoryName && (
                <span className="absolute top-4 left-4 text-sm font-medium bg-white/70 backdrop-blur-sm text-gray-700 px-3 py-1 rounded-full">
                  {product.categoryName}
                </span>
              )}
              {product.images.length > 1 && (
                <>
                  <button
                    onClick={e => { e.stopPropagation(); setActiveImage(i => (i - 1 + product.images.length) % product.images.length) }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white shadow-sm transition-colors"
                  >
                    <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); setActiveImage(i => (i + 1) % product.images.length) }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white shadow-sm transition-colors"
                  >
                    <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {product.images.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImage(i)}
                        className={`w-2 h-2 rounded-full transition-colors ${i === activeImage ? 'bg-white' : 'bg-white/50'}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={img.id}
                    onClick={() => setActiveImage(i)}
                    className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                      i === activeImage ? 'border-black' : 'border-transparent hover:border-gray-300'
                    }`}
                  >
                    <img src={img.url} alt={img.altText ?? product.name} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className={`h-96 md:h-full min-h-80 rounded-2xl bg-gradient-to-br ${gradientFromId(product.id)} flex items-end p-6`}>
            {product.categoryName && (
              <span className="text-sm font-medium bg-white/70 backdrop-blur-sm text-gray-700 px-3 py-1 rounded-full">
                {product.categoryName}
              </span>
            )}
          </div>
        )}

        {/* Info */}
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
          <p className="mt-3 text-gray-600 leading-relaxed">{product.description}</p>

          <div className="mt-6">
            <span className="text-3xl font-bold text-gray-900">{formatPrice(price)}</span>
          </div>

          {sizes.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-medium text-gray-700 mb-2">{t('product.size')}</p>
              <div className="flex flex-wrap gap-2">
                {sizes.map(size => {
                  const variant = product.variants.find(
                    v => v.size === size && (selectedVariant ? v.color === selectedVariant.color : true)
                  ) || product.variants.find(v => v.size === size)
                  const isSelected = selectedVariant?.size === size
                  const outOfStock = variant?.stockQuantity === 0
                  return (
                    <button
                      key={size}
                      disabled={outOfStock}
                      onClick={() => variant && setSelectedVariant(variant)}
                      className={`px-4 py-2 rounded-lg text-sm border transition-all
                        ${isSelected ? 'bg-black text-white border-black' : 'border-gray-200 hover:border-gray-400'}
                        ${outOfStock ? 'opacity-40 cursor-not-allowed line-through' : ''}
                      `}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {colors.length > 1 && (
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-700 mb-2">{t('product.color')}</p>
              <div className="flex flex-wrap gap-2">
                {colors.map(color => {
                  const variant = product.variants.find(
                    v => v.color === color && (selectedVariant ? v.size === selectedVariant.size : true)
                  ) || product.variants.find(v => v.color === color)
                  const isSelected = selectedVariant?.color === color
                  return (
                    <button
                      key={color}
                      onClick={() => variant && setSelectedVariant(variant)}
                      className={`px-4 py-2 rounded-lg text-sm border transition-all
                        ${isSelected ? 'bg-black text-white border-black' : 'border-gray-200 hover:border-gray-400'}
                      `}
                    >
                      {color}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <p className="text-sm font-medium text-gray-700">{t('product.qty')}</p>
            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-gray-50 text-lg leading-none">−</button>
              <span className="px-4 py-2 text-sm font-medium">{quantity}</span>
              <button onClick={() => setQuantity(q => q + 1)} className="px-3 py-2 hover:bg-gray-50 text-lg leading-none">+</button>
            </div>
            {selectedVariant && (
              <span className="text-sm text-gray-400">
                {selectedVariant.stockQuantity} {t('product.inStock')}
              </span>
            )}
          </div>

          <button
            onClick={handleAddToCart}
            disabled={!selectedVariant || selectedVariant.stockQuantity === 0}
            className={`mt-8 w-full py-3 rounded-xl font-medium text-sm transition-all
              ${added
                ? 'bg-green-600 text-white'
                : 'bg-black text-white hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed'
              }
            `}
          >
            {added ? t('product.addedToCart') : selectedVariant?.stockQuantity === 0 ? t('product.outOfStock') : t('product.addToCart')}
          </button>

          {selectedVariant && (
            <p className="mt-2 text-center text-xs text-gray-400">SKU: {selectedVariant.sku}</p>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightbox(false)}
        >
          <button
            className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            onClick={() => setLightbox(false)}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {product.images.length > 1 && (
            <>
              <button
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                onClick={e => { e.stopPropagation(); setActiveImage(i => (i - 1 + product.images.length) % product.images.length) }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                onClick={e => { e.stopPropagation(); setActiveImage(i => (i + 1) % product.images.length) }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          <img
            src={product.images[activeImage].url}
            alt={product.images[activeImage].altText ?? product.name}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg"
            onClick={e => e.stopPropagation()}
          />

          {product.images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {product.images.map((_, i) => (
                <button
                  key={i}
                  onClick={e => { e.stopPropagation(); setActiveImage(i) }}
                  className={`w-2 h-2 rounded-full transition-colors ${i === activeImage ? 'bg-white' : 'bg-white/40'}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Related products */}
      {product.relatedProducts && product.relatedProducts.length > 0 && (
        <div className="mt-16">
          <h2 className="text-lg font-bold text-gray-900 mb-6">{t('product.relatedTitle')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {product.relatedProducts.map(rp => (
              <Link key={rp.id} href={`/products/${rp.id}`}
                className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <div className="aspect-square bg-gray-100 overflow-hidden">
                  {rp.primaryImageUrl ? (
                    <img
                      src={rp.primaryImageUrl}
                      alt={rp.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${gradientFromId(rp.id)}`} />
                  )}
                </div>
                <div className="p-3">
                  <p className="text-sm font-medium text-gray-900 truncate">{rp.name}</p>
                  <p className="text-sm text-gray-500 mt-0.5">{formatPrice(rp.basePrice)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
