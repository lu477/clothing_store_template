import Link from 'next/link'
import type { Product } from '@/lib/types'
import { formatPrice } from '@/lib/format'

// Generates a deterministic pastel gradient from product id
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
  const idx = id.charCodeAt(0) % colors.length
  return colors[idx]
}

export default function ProductCard({ product }: { product: Product }) {
  const price = product.variants.length > 0
    ? Math.min(...product.variants.map(v => v.priceOverride ?? product.basePrice))
    : product.basePrice

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow">
        {/* Image */}
        {product.images.length > 0 ? (
          <div className="relative h-56 bg-gray-100 overflow-hidden">
            <img
              src={product.images[0].url}
              alt={product.images[0].altText || product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            {product.categoryName && (
              <span className="absolute bottom-2 left-2 text-xs font-medium bg-white/70 backdrop-blur-sm text-gray-700 px-2 py-1 rounded-full">
                {product.categoryName}
              </span>
            )}
          </div>
        ) : (
          <div className={`h-56 bg-gradient-to-br ${gradientFromId(product.id)} flex items-end p-4`}>
            {product.categoryName && (
              <span className="text-xs font-medium bg-white/70 backdrop-blur-sm text-gray-700 px-2 py-1 rounded-full">
                {product.categoryName}
              </span>
            )}
          </div>
        )}

        {/* Info */}
        <div className="p-4">
          <h3 className="font-medium text-gray-900 group-hover:text-black truncate">
            {product.name}
          </h3>
          <p className="mt-1 text-sm text-gray-500 line-clamp-2">{product.description}</p>
          <div className="mt-3">
            <span className="text-lg font-semibold text-gray-900">
              {formatPrice(price)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
