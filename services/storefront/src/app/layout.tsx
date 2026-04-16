import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { CartProvider } from '@/context/CartContext'
import { LangProvider } from '@/context/LangContext'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'Clothing Store',
  description: 'Modern clothing store',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr">
      <body className="bg-gray-50 text-gray-900 antialiased">
        <LangProvider>
          <AuthProvider>
            <CartProvider>
              <Navbar />
              <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {children}
              </main>
            </CartProvider>
          </AuthProvider>
        </LangProvider>
      </body>
    </html>
  )
}
