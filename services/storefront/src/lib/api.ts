import type {
  AuthResponse, Category, Order, PageResponse,
  PaymentResponse, Product, ProductImage, ProductVariant, RelatedProduct,
} from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('token')
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || err.title || 'Request failed')
  }

  // 204 No Content
  if (res.status === 204) return undefined as T
  return res.json()
}

async function upload<T>(path: string, formData: FormData): Promise<T> {
  const token = getToken()
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || err.title || 'Upload failed')
  }
  return res.json()
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { email: string; password: string; firstName: string; lastName: string }) =>
    request<AuthResponse>('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<AuthResponse>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(data) }),
}

// ── Products ──────────────────────────────────────────────────────────────────

export const productApi = {
  list: (params?: { categorySlug?: string; search?: string; page?: number; size?: number }) => {
    const qs = new URLSearchParams()
    if (params?.categorySlug) qs.set('category', params.categorySlug)
    if (params?.search)       qs.set('search', params.search)
    if (params?.page != null) qs.set('page', String(params.page))
    if (params?.size != null) qs.set('size', String(params.size))
    return request<PageResponse<Product>>(`/api/v1/products?${qs}`)
  },

  get: (id: string) => request<Product>(`/api/v1/products/${id}`),

  create: (data: { name: string; description: string; basePrice: number; categoryId?: string }) =>
    request<Product>('/api/v1/products', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: { name?: string; description?: string; basePrice?: number; categoryId?: string; isActive?: boolean }) =>
    request<Product>(`/api/v1/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string) => request<void>(`/api/v1/products/${id}`, { method: 'DELETE' }),

  createVariant: (productId: string, data: { sku: string; size: string; color: string; stockQuantity: number; priceOverride?: number | null }) =>
    request<ProductVariant>(`/api/v1/products/${productId}/variants`, { method: 'POST', body: JSON.stringify(data) }),

  updateStock: (variantId: string, stockQuantity: number) =>
    request<ProductVariant>(`/api/v1/products/variants/${variantId}/stock`, { method: 'PATCH', body: JSON.stringify({ stockQuantity }) }),

  uploadImages: (productId: string, files: File[]) => {
    const fd = new FormData()
    files.forEach(f => fd.append('files', f))
    return upload<ProductImage[]>(`/api/v1/products/${productId}/images`, fd)
  },

  deleteImage: (imageId: string) =>
    request<void>(`/api/v1/products/images/${imageId}`, { method: 'DELETE' }),

  setImagePrimary: (imageId: string) =>
    request<ProductImage[]>(`/api/v1/products/images/${imageId}/primary`, { method: 'PATCH' }),

  getRelatedIds: (productId: string) =>
    request<string[]>(`/api/v1/products/${productId}/related/ids`),

  setRelated: (productId: string, relatedProductIds: string[]) =>
    request<RelatedProduct[]>(`/api/v1/products/${productId}/related`, {
      method: 'PUT',
      body: JSON.stringify({ relatedProductIds }),
    }),
}

export const categoryApi = {
  list: () => request<Category[]>('/api/v1/categories'),

  create: (data: { name: string; slug: string; parentId?: string | null }) =>
    request<Category>('/api/v1/categories', { method: 'POST', body: JSON.stringify(data) }),

  delete: (id: string) =>
    request<void>(`/api/v1/categories/${id}`, { method: 'DELETE' }),
}

// ── Orders ────────────────────────────────────────────────────────────────────

export const orderApi = {
  create: (data: {
    customerEmail: string
    shippingAddress: string
    notes?: string
    items: { variantId: string; quantity: number }[]
  }) => request<Order>('/api/v1/orders', { method: 'POST', body: JSON.stringify(data) }),

  getByEmail: (email: string) =>
    request<Order[]>(`/api/v1/orders?email=${encodeURIComponent(email)}`),

  getById: (id: string) => request<Order>(`/api/v1/orders/${id}`),

  adminList: (params?: { status?: string; page?: number; size?: number }) => {
    const qs = new URLSearchParams()
    if (params?.status) qs.set('status', params.status)
    if (params?.page != null) qs.set('page', String(params.page))
    if (params?.size != null) qs.set('size', String(params.size))
    return request<PageResponse<Order>>(`/api/v1/orders/admin?${qs}`)
  },

  updateStatus: (id: string, status: string) =>
    request<Order>(`/api/v1/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
}

// ── Payments ──────────────────────────────────────────────────────────────────

export const paymentApi = {
  initiate: (data: {
    orderId: string
    amount: number
    currency: string
    returnUrl: string
    cancelUrl: string
  }) => request<PaymentResponse>('/api/v1/payments/initiate', { method: 'POST', body: JSON.stringify(data) }),

  capture: (paypalOrderId: string) =>
    request<PaymentResponse>(`/api/v1/payments/capture/${paypalOrderId}`, { method: 'POST' }),
}
