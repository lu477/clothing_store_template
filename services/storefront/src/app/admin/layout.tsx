'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useLang } from '@/context/LangContext'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const { t } = useLang()

  useEffect(() => {
    if (!isAuthenticated) { router.replace('/auth/login'); return }
    if (user?.role !== 'ADMIN') { router.replace('/'); return }
  }, [isAuthenticated, user, router])

  if (!isAuthenticated || user?.role !== 'ADMIN') return null

  const nav = [
    { label: t('admin.navOrders'), href: '/admin/orders' },
    { label: t('admin.navProducts'), href: '/admin/products' },
    { label: t('admin.navCategories'), href: '/admin/categories' },
  ]

  return (
    <div className="flex min-h-screen -mx-4 sm:-mx-6 lg:-mx-8 -my-8">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 bg-gray-900 text-white flex flex-col">
        <div className="px-5 py-5 border-b border-gray-700">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t('admin.sidebarLabel')}</p>
          <p className="mt-1 text-sm font-medium text-white truncate">{user.email}</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${pathname.startsWith(item.href)
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-gray-700">
          <Link href="/" className="block px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            {t('admin.backToStore')}
          </Link>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 bg-gray-50 overflow-auto p-8">
        {children}
      </main>
    </div>
  )
}
