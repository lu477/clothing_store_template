'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { paymentApi } from '@/lib/api'
import type { PaymentResponse } from '@/lib/types'
import { formatPrice } from '@/lib/format'

function PaymentReturnContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [payment, setPayment] = useState<PaymentResponse | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = searchParams.get('token') // PayPal passes token = paypalOrderId
    if (!token) {
      router.replace('/')
      return
    }

    paymentApi.capture(token)
      .then(p => {
        setPayment(p)
        setStatus('success')
      })
      .catch(err => {
        setError(err instanceof Error ? err.message : 'Payment capture failed.')
        setStatus('error')
      })
  }, [searchParams, router])

  if (status === 'loading') {
    return (
      <div className="text-center py-24">
        <svg className="animate-spin h-8 w-8 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <p className="text-gray-500">Completing your payment…</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="max-w-md mx-auto text-center py-24">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Payment Failed</h1>
        <p className="text-gray-500 mb-8">{error}</p>
        <Link href="/" className="bg-black text-white px-6 py-3 rounded-xl text-sm hover:bg-gray-800">
          Return to shop
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto text-center py-24">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
      <p className="text-gray-500 mb-2">Thank you for your order.</p>
      {payment && (
        <p className="text-sm text-gray-400 mb-8">
          Amount: <span className="font-medium text-gray-700">{formatPrice(payment.amount)}</span>
        </p>
      )}
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link href="/orders" className="bg-black text-white px-6 py-3 rounded-xl text-sm hover:bg-gray-800">
          View my orders
        </Link>
        <Link href="/" className="border border-gray-200 text-gray-700 px-6 py-3 rounded-xl text-sm hover:bg-gray-50">
          Continue shopping
        </Link>
      </div>
    </div>
  )
}

export default function PaymentReturnPage() {
  return (
    <Suspense fallback={
      <div className="text-center py-24">
        <svg className="animate-spin h-8 w-8 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <p className="text-gray-500">Loading…</p>
      </div>
    }>
      <PaymentReturnContent />
    </Suspense>
  )
}
