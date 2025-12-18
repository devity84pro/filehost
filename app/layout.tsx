
import React from 'react'
import './globals.css'
import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Footer } from '@/components/Footer'

// 1. Configure Inter Font (UI)
const interFont = Inter({ 
  subsets: ['latin'], 
  variable: '--font-inter',
  display: 'swap',
})

// 2. Configure Code Font (Data/Numbers)
const monoFont = JetBrains_Mono({ 
  subsets: ['latin'], 
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Voltzy',
  description: 'Secure, high-capacity file hosting.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${interFont.variable} ${monoFont.variable} font-sans bg-black antialiased selection:bg-primary-500 selection:text-white flex flex-col min-h-screen`}>
        <div className="flex-grow">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  )
}
