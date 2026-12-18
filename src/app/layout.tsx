import type { Metadata, Viewport } from "next";
import "@fontsource/cairo/400.css";
import "@fontsource/cairo/600.css";
import "@fontsource/cairo/700.css";
import "@fontsource/cairo/800.css";
import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/500.css";
import "@fontsource/tajawal/700.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "./globals.css";
import { AppHeader } from "@/components/shell/AppHeader";
import { DemoBanner } from "@/components/shell/DemoBanner";
import { HubNav } from "@/components/shell/HubNav";
import { ServiceWorkerRegister } from "@/components/shell/ServiceWorkerRegister";
import { PREPAINT_SCRIPT } from "@/lib/prefs/store";

export const metadata: Metadata = {
  title: { default: "ثروتي وأحلامي", template: "%s · ثروتي وأحلامي" },
  description: "مساحتكِ المالية الخاصة: ثروتكِ، أحلامكِ، وتعلّمكِ — محلياً على جهازكِ.",
  applicationName: "ثروتي وأحلامي",
  appleWebApp: { capable: true, title: "ثروتي وأحلامي", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#4A2036",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-privacy="off"
      data-mode="starter"
      data-vault="demo"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-50 focus:rounded-full focus:bg-silk focus:px-4 focus:py-2"
        >
          تخطي إلى المحتوى
        </a>
        <AppHeader />
        <DemoBanner />
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-8 lg:grid lg:grid-cols-[13.5rem_1fr] lg:gap-8 lg:pb-12">
          <HubNav />
          <main id="main" tabIndex={-1} className="min-w-0 focus:outline-none">
            {children}
          </main>
        </div>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
