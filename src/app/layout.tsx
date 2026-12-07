import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { LoungeProvider } from "@/context/LoungeContext";
import { SiteProvider } from "@/context/SiteContext";
import { fetchSiteData } from "@/services/content";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BookingModal from "@/components/booking/BookingModal";
import MyBookingsDrawer from "@/components/booking/MyBookingsDrawer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

// Content is edited in the Admin Panel — render every request with the latest values
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await fetchSiteData();
  return {
    title: { default: content.brand.seoTitle, template: `%s · ${content.brand.name}` },
    description: content.brand.seoDescription,
    applicationName: content.brand.name,
    icons: { icon: "/favicon.svg" },
    openGraph: { siteName: content.brand.name, title: content.brand.seoTitle, description: content.brand.seoDescription, type: "website" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0F3D2E",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await fetchSiteData();
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-dvh antialiased">
        <SiteProvider value={site}>
          <AuthProvider>
            <LoungeProvider>
              <Navbar />
              <main className="relative">{children}</main>
              <Footer />
              <BookingModal />
              <MyBookingsDrawer />
            </LoungeProvider>
          </AuthProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
