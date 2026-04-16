export interface ProductVariant {
  id: string
  sku: string
  size: string
  color: string
  stockQuantity: number
  priceOverride: number | null
}

export interface ProductImage {
  id: string
  url: string
  altText: string
  isPrimary: boolean
  sortOrder: number
}

export interface RelatedProduct {
  id: string
  name: string
  basePrice: number
  primaryImageUrl: string | null
}

export interface Product {
  id: string
  name: string
  description: string
  basePrice: number
  categoryId: string
  categoryName: string
  isActive: boolean
  variants: ProductVariant[]
  images: ProductImage[]
  relatedProducts: RelatedProduct[]
  createdAt: string
  updatedAt: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface Category {
  id: string
  name: string
  slug: string
  parentId: string | null
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  createdAt: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface OrderItem {
  id: string
  variantId: string
  productName: string
  sku: string
  size: string
  color: string
  quantity: number
  unitPrice: number
}

export interface Order {
  id: string
  customerEmail: string
  status: string
  totalAmount: number
  shippingAddress: string
  notes: string | null
  items: OrderItem[]
  createdAt: string
  updatedAt: string
}

export interface PaymentResponse {
  id: string
  orderId: string
  paypalOrderId: string
  status: string
  amount: number
  currency: string
  approvalUrl: string | null
  createdAt: string
  updatedAt: string
}

export interface CartItem {
  variantId: string
  productId: string
  productName: string
  size: string
  color: string
  sku: string
  quantity: number
  price: number
}
