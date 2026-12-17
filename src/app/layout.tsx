import type { Metadata, Viewport } from "next";
import TextAnimator from "@/components/ui/TextAnimator";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { LoungeProvider } from "@/context/LoungeContext";
import { SiteProvider } from "@/context/SiteContext";
import { fetchSiteData } from "@/services/content";
import { businessContact, parseUsAddress, phoneE164 } from "@/lib/contact";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PaymentReturn from "@/components/booking/PaymentReturn";
import BookingModal from "@/components/booking/BookingModal";
import MyBookingsDrawer from "@/components/booking/MyBookingsDrawer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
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
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.png", type: "image/png", sizes: "512x512" },
      ],
      apple: "/apple-icon.png",
    },
    openGraph: { siteName: content.brand.name, title: content.brand.seoTitle, description: content.brand.seoDescription, type: "website" },
    formatDetection: { telephone: true, email: true, address: true },
    other: {
      ...(content.contact.phone ? { "business:contact_data:phone_number": phoneE164(content.contact.phone) } : {}),
      ...(content.contact.email ? { "business:contact_data:email": content.contact.email } : {}),
      ...(content.contact.address ? { "business:contact_data:street_address": content.contact.address.replace(/\s*\n\s*/g, ", ") } : {}),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0E7C14",
};

const DAY_SCHEMA = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const hh = (h: number) => `${String(h % 24).padStart(2, "0")}:00`;

/** schema.org LocalBusiness data so search engines show the live phone, address, email and hours. */
function businessJsonLd(content: Awaited<ReturnType<typeof fetchSiteData>>["content"], siteUrl: string) {
  const ci = businessContact(content.contact);
  const socials = Object.values(content.contact.socials).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "SportsActivityLocation",
    name: content.brand.name,
    description: content.brand.seoDescription,
    ...(siteUrl ? { url: siteUrl } : {}),
    ...(ci.phone ? { telephone: phoneE164(ci.phone) || ci.phone } : {}),
    ...(ci.email ? { email: ci.email } : {}),
    ...(ci.address ? { address: { "@type": "PostalAddress", ...parseUsAddress(ci.address) } } : {}),
    ...(ci.mapHref ? { hasMap: ci.mapHref } : {}),
    ...(socials.length ? { sameAs: socials } : {}),
    openingHoursSpecification: content.hours.days
      .filter((d) => !d.closed)
      .map((d) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAY_SCHEMA[d.day], opens: hh(d.open), closes: d.close >= 24 ? "23:59" : hh(d.close) })),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await fetchSiteData();
  const jsonLd = businessJsonLd(site.content, process.env.NEXT_PUBLIC_SITE_URL ?? "");
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-dvh antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <SiteProvider value={site}>
          <AuthProvider>
            <LoungeProvider>
              <Navbar />
              <main className="relative">{children}</main>
              <TextAnimator />
              <Footer />
              <BookingModal />
              <MyBookingsDrawer />
              <PaymentReturn />
            </LoungeProvider>
          </AuthProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
