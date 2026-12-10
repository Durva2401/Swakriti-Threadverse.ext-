import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";
import { AppProvider } from "@/lib/app-provider";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { DemoBanner } from "@/components/site/demo-banner";
import { CartDrawer } from "@/components/site/cart-drawer";

export const metadata: Metadata = {
  title: { default: "Swakriti | Verified handmade from Indian makers", template: "%s | Swakriti" },
  description:
    "Discover authentic Indian craftsmanship, support independent makers, and bring home products made with purpose.",
};

export const viewport: Viewport = { themeColor: "#173D32" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <AppProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-forest focus:px-4 focus:py-2 focus:text-ivory">
            Skip to content
          </a>
          <DemoBanner />
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <CartDrawer />
          <Toaster
            position="bottom-right"
            toastOptions={{ style: { background: "#173D32", color: "#F8F5EF", border: "none", fontFamily: "Inter, sans-serif" } }}
          />
        </AppProvider>
      </body>
    </html>
  );
}
