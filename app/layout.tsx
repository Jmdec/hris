// app/layout.tsx

import "@/styles/globals.css";
import Providers from "./providers";
import ConditionalLayout from "@/components/conditional-layout";

import { poppins } from "@/config/fonts";
import { SITE_URL } from "@/lib/seo";
import { Toaster } from "react-hot-toast";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";

const APP_NAME = "HRIS";
const APP_TITLE = "HRIS | Human Resource Information System";
const APP_DESCRIPTION =
  "Human Resource Information System for attendance, timekeeping, leave, payroll, evaluations, and employee records.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: APP_TITLE,
    template: `%s | ${APP_NAME}`,
  },

  description: APP_DESCRIPTION,
  applicationName: APP_NAME,

  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },

  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "black-translucent",
  },

  // Internal system: keep it out of search engines.
  robots: {
    index: false,
    follow: false,
  },

  openGraph: {
    type: "website",
    locale: "en_PH",
    siteName: APP_NAME,
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },

  twitter: {
    card: "summary",
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },

  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      {
        url: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: "/apple-touch-icon.png",
    shortcut: "/favicon.ico",
  },

  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#312e81",
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="en-PH" suppressHydrationWarning>
      <body className={`${poppins.className} antialiased`}>
        <Providers>
          <ConditionalLayout>{children}</ConditionalLayout>

          {/* Toast Notifications */}
          <Toaster position="top-center" reverseOrder={false} />

          {/* Vercel Analytics */}
          <Analytics />

          {/* Vercel Speed Insights */}
          <SpeedInsights />
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
