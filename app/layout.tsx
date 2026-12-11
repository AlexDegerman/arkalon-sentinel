import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'
import { Inter, JetBrains_Mono } from 'next/font/google'

export const metadata: Metadata = {
  title: 'Arkalon Sentinel',
  description: 'Private error tracking',
  robots: { index: false, follow: false }
}

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-inter'
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-jetbrains-mono'
})

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}