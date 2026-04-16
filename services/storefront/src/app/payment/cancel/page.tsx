import Link from 'next/link'

export default function PaymentCancelPage() {
  return (
    <div className="max-w-md mx-auto text-center py-24">
      <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg className="w-8 h-8 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <h1 className="text-xl font-bold text-gray-900 mb-2">Payment Cancelled</h1>
      <p className="text-gray-500 mb-8">
        Your payment was cancelled. Your cart items are still saved — you can try again anytime.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link href="/cart" className="bg-black text-white px-6 py-3 rounded-xl text-sm hover:bg-gray-800">
          Back to cart
        </Link>
        <Link href="/" className="border border-gray-200 text-gray-700 px-6 py-3 rounded-xl text-sm hover:bg-gray-50">
          Browse products
        </Link>
      </div>
    </div>
  )
}
