'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart } from '@/context/CartContext'
import { useAuth } from '@/context/AuthContext'
import { orderApi } from '@/lib/api'
import { formatPrice } from '@/lib/format'
import { useLang } from '@/context/LangContext'

interface AddressForm {
  fullName: string
  street: string
  city: string
  postalCode: string
  country: string
  phone: string
}

const EMPTY_ADDRESS: AddressForm = {
  fullName: '',
  street: '',
  city: '',
  postalCode: '',
  country: 'Srbija',
  phone: '',
}

export default function CheckoutPage() {
  const router = useRouter()
  const { items, totalPrice, clearCart } = useCart()
  const { user, isAuthenticated } = useAuth()
  const { t } = useLang()

  const [guestMode, setGuestMode] = useState(false)
  const [email, setEmail] = useState(user?.email ?? '')
  const [addr, setAddr] = useState<AddressForm>(EMPTY_ADDRESS)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [orderId, setOrderId] = useState('')
  const [confirmedTotal, setConfirmedTotal] = useState(0)

  useEffect(() => {
    if (items.length === 0 && !success) router.replace('/cart')
  }, [items.length, success, router])

  // Show gate only for unauthenticated users who haven't chosen yet
  const showGate = !isAuthenticated && !guestMode

  if (items.length === 0 && !success) return null

  // ── Auth gate ──────────────────────────────────────────────────────────────
  if (showGate) {
    return (
      <div className="max-w-md mx-auto py-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">{t('checkout.title')}</h1>
        <p className="text-sm text-gray-400 text-center mb-10">{formatPrice(totalPrice)}</p>

        {/* Sign in option */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-4 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M15 9a3 3 0 11-6 0 3 3 0 016 0zm-9 9a6 6 0 1112 0H6z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900 text-sm mb-1">{t('checkout.gateSignInTitle')}</p>
              <p className="text-xs text-gray-500 mb-4">{t('checkout.gateSignInDesc')}</p>
              <Link
                href={`/auth/login?redirect=/checkout`}
                className="inline-block bg-black text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-gray-800 transition-colors"
              >
                {t('nav.login')}
              </Link>
            </div>
          </div>
        </div>

        {/* Guest option */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900 text-sm mb-1">{t('checkout.gateGuestTitle')}</p>
              <p className="text-xs text-gray-500 mb-4">{t('checkout.gateGuestDesc')}</p>
              <button
                onClick={() => setGuestMode(true)}
                className="inline-block border border-gray-200 text-gray-700 text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-gray-50 transition-colors"
              >
                {t('checkout.gateGuestBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const set = (field: keyof AddressForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setAddr(prev => ({ ...prev, [field]: e.target.value }))

  const formatAddress = (a: AddressForm) =>
    [a.fullName, a.street, `${a.postalCode} ${a.city}`, a.country, a.phone]
      .filter(Boolean).join('\n')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const order = await orderApi.create({
        customerEmail: email,
        shippingAddress: formatAddress(addr),
        notes: notes || undefined,
        items: items.map(i => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      })
      setConfirmedTotal(totalPrice)
      clearCart()
      setOrderId(order.id)
      setSuccess(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('checkout.error'))
    } finally {
      setLoading(false)
    }
  }

  // ── Success screen ─────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('checkout.successTitle')}</h1>
        <p className="text-gray-500 mb-1">{t('checkout.successThankYou', { name: addr.fullName })}</p>
        <p className="text-gray-500 mb-8">{t('checkout.successMessage', { price: formatPrice(confirmedTotal) })}</p>
        <p className="text-xs text-gray-400 mb-8 font-mono">#{orderId.slice(0, 8).toUpperCase()}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/orders"
            className="bg-black text-white px-6 py-3 rounded-xl text-sm font-medium hover:bg-gray-800">
            {t('checkout.viewOrders')}
          </Link>
          <Link href="/"
            className="border border-gray-200 text-gray-700 px-6 py-3 rounded-xl text-sm hover:bg-gray-50">
            {t('checkout.continueShopping')}
          </Link>
        </div>
      </div>
    )
  }

  // ── Checkout form ──────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">{t('checkout.title')}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Order summary */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">{t('checkout.orderSummary')}</h2>
          <div className="space-y-2">
            {items.map(item => (
              <div key={item.variantId} className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {item.productName}
                  <span className="text-gray-400"> × {item.quantity}</span>
                  <span className="text-gray-400 ml-1">({item.size} / {item.color})</span>
                </span>
                <span className="font-medium text-gray-900">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 mt-4 pt-4 flex justify-between font-bold text-gray-900">
            <span>{t('checkout.total')}</span>
            <span>{formatPrice(totalPrice)}</span>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">{t('checkout.contact')}</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('checkout.email')}</label>
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              disabled={isAuthenticated}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('checkout.phone')}</label>
            <input
              type="tel" required value={addr.phone} onChange={set('phone')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>
        </div>

        {/* Shipping address */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">{t('checkout.shippingAddress')}</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('checkout.fullName')}</label>
            <input required value={addr.fullName} onChange={set('fullName')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('checkout.street')}</label>
            <input required value={addr.street} onChange={set('street')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('checkout.city')}</label>
              <input required value={addr.city} onChange={set('city')}
                className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('checkout.postalCode')}</label>
              <input required value={addr.postalCode} onChange={set('postalCode')}
                className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('checkout.country')}</label>
            <input required value={addr.country} onChange={set('country')}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            {t('checkout.notes')} <span className="text-gray-400 font-normal">{t('checkout.notesOptional')}</span>
          </label>
          <textarea
            value={notes} onChange={e => setNotes(e.target.value)}
            rows={2} placeholder={t('checkout.notesPlaceholder')}
            className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none"
          />
        </div>

        {/* Pay on delivery */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">{t('checkout.payOnDelivery')}</p>
            <p className="text-xs text-gray-400 mt-0.5">{t('checkout.payOnDeliverySub')}</p>
          </div>
          <div className="ml-auto">
            <div className="w-4 h-4 rounded-full border-2 border-black bg-black flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-white" />
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-400 text-center -mt-2">
          {t('checkout.deliveryWarning')}
        </p>

        <button
          type="submit" disabled={loading}
          className="w-full bg-black text-white py-3.5 rounded-xl font-medium text-sm hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {t('checkout.placingOrder')}
            </>
          ) : (
            t('checkout.placeOrder', { total: formatPrice(totalPrice) })
          )}
        </button>
      </form>
    </div>
  )
}
