import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Lora } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  style: ["normal", "italic"],
})

export const metadata: Metadata = {
  title: "Juay Kai Xun — Software Engineer",
  description: "Junior Software Engineer at watchTowr, based in Singapore. Building software, exploring cloud and AI, and sharing projects including Briefing, an AI reading page.",
  generator: "kaixun.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} ${lora.variable}`}
        style={{ fontFamily: "var(--font-geist-sans), sans-serif" }}
      >
        <Suspense fallback={null}>{children}</Suspense>
        <Analytics />
      </body>
    </html>
  )
}
