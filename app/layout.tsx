import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Gabarito } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import AnalyticsObserver from "@/components/AnalyticsObserver";
import SectionScroll from "@/components/SectionScroll";
import JsonLd from "@/components/JsonLd";
import { siteConfig } from "@/config/site";
import { getWebsiteSchema } from "@/lib/structuredData";

const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.applicationName,
  keywords: siteConfig.keywords,
  authors: siteConfig.authors,
  creator: siteConfig.creator,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_AU",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} website preview`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-AU" className={gabarito.variable} data-scroll-behavior="smooth">
      <body>
        <link rel="describedby" href="/llms.txt" type="text/plain" />
        <JsonLd data={getWebsiteSchema()} />
        <AnalyticsObserver />
        <SectionScroll />
        {children}
        <footer className="site-footer sheet">
          <div className="wrap">
            <p>© {new Date().getFullYear()} Jeremy Traini</p>
            <p>
              For AI agents: <a href="/llms.txt">llms.txt</a>
            </p>
          </div>
        </footer>
        <SpeedInsights />
        <Analytics />
        <GoogleAnalytics gaId="G-LTDR8ZYE09" />
      </body>
    </html>
  );
}
