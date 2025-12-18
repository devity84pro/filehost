
import React from 'react'
import './globals.css'
import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Footer } from '@/components/Footer'
import { ThemeProvider } from '@/providers/ThemeProvider'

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
    <html lang="en" data-theme="dark">
      <head>
        {/* <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const theme = localStorage.getItem('voltzy-theme') || 'dark';
                if (['light', 'dark'].includes(theme)) {
                  document.documentElement.setAttribute('data-theme', theme);
                } else {
                  document.documentElement.setAttribute('data-theme', 'dark');
                }
              })();
            `,
          }}
        /> */}
      </head>
      <body className={`${interFont.variable} ${monoFont.variable} font-sans bg-white dark:bg-black antialiased selection:bg-primary-500 selection:text-white flex flex-col min-h-screen`}>
        <ThemeProvider
          attribute='data-theme'
          defaultTheme='dark'
          enableSystem={false}
          disableTransitionOnChange
        >

          <div className="flex-grow">
            {children}
          </div>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
