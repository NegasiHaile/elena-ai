import type { Metadata } from "next";
import { APP_TAGLINE, APP_NAME } from "@/constants/app";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { DemoBar } from "@/components/demo-notice";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { LAYOUT_SCRIPT } from "@/lib/workspace-layout-script";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  // Absolute base for link-preview images (opengraph-image.png); set SITE_URL in production.
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: `${APP_NAME} · ${APP_TAGLINE}`, template: `%s · ${APP_NAME}` },
  description: "Blind, human evaluation of translation, speech-to-text and text-to-speech models for African languages, across domains.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        {/* Tiny and synchronous: applies the saved workspace layout before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: LAYOUT_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground flex min-h-full flex-col font-sans">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <DemoBar />
          <SiteHeader />
          <main className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-5 sm:px-6 sm:py-8 lg:px-12 lg:py-9">{children}</main>
          <SiteFooter />
          <Toaster position="bottom-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
