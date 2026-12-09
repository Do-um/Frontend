import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Space_Grotesk } from "next/font/google"

import "./globals.css"

// Latin display face; Hangul falls back to Pretendard via --font-display.
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["300", "500", "700"], variable: "--font-space-grotesk" })

const DEFAULT_SITE_URL = "https://kmu-doum.vercel.app"
const SITE_DESCRIPTION = "Official DO,UM website"

function resolveMetadataBase() {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    DEFAULT_SITE_URL,
  ]

  for (const candidate of candidates) {
    if (!candidate) {
      continue
    }

    const trimmed = candidate.trim()
    if (!trimmed) {
      continue
    }

    const normalized = trimmed.startsWith("http://") || trimmed.startsWith("https://") ? trimmed : `https://${trimmed}`

    try {
      return new URL(normalized)
    } catch {
      continue
    }
  }

  return new URL(DEFAULT_SITE_URL)
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "DO,UM",
    template: "%s | DO,UM",
  },
  description: SITE_DESCRIPTION,
  applicationName: "DO,UM",
  openGraph: {
    title: "DO,UM",
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: "DO,UM",
    locale: "ko_KR",
    type: "website",
    images: [
      {
        url: "/hero-banner.svg",
        width: 1280,
        height: 366,
        alt: "DO,UM website preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DO,UM",
    description: SITE_DESCRIPTION,
    images: ["/hero-banner.svg"],
  },
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ko" className={spaceGrotesk.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
