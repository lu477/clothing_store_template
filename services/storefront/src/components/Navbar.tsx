'use client'

import Link from 'next/link'
import { useCart } from '@/context/CartContext'
import { useAuth } from '@/context/AuthContext'
import { useLang } from '@/context/LangContext'

export default function Navbar() {
  const { totalItems } = useCart()
  const { user, logout, isAuthenticated } = useAuth()
  const { lang, setLang, t } = useLang()

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

        {/* Logo */}
        <Link href="/" className="text-xl font-bold tracking-tight text-gray-900">
          CLOTHING STORE
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-6">
          {isAuthenticated && (
            <Link href="/orders" className="text-sm text-gray-600 hover:text-gray-900">
              {t('nav.orders')}
            </Link>
          )}

          {user?.role === 'ADMIN' && (
            <Link href="/admin" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
              {t('nav.admin')}
            </Link>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                {t('nav.hi', { name: user?.firstName ?? '' })}
              </span>
              <button
                onClick={logout}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Link href="/auth/login" className="text-sm text-gray-600 hover:text-gray-900">
                {t('nav.login')}
              </Link>
              <Link
                href="/auth/register"
                className="text-sm bg-black text-white px-4 py-2 rounded-md hover:bg-gray-800"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}

          {/* Cart */}
          <Link href="/cart" className="relative p-2">
            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
            </svg>
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 bg-black text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </Link>

          {/* Language switcher */}
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden text-xs font-medium">
            <button
              onClick={() => setLang('sr')}
              className={`px-2.5 py-1.5 transition-colors ${lang === 'sr' ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              SR
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-2.5 py-1.5 transition-colors ${lang === 'en' ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
