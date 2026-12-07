import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { LoungeProvider } from "@/context/LoungeContext";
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

export const metadata: Metadata = {
  title: {
    default: "Lucky Shot — Elevate Your Game, Shape Your Swing",
    template: "%s · Lucky Shot",
  },
  description:
    "Experience the thrill of virtual golf, then elevate your real game with us at Lucky Shot. Play, Improve, Conquer!",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0F2E1D",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-dvh antialiased">
        <AuthProvider>
          <LoungeProvider>
            <Navbar />
            <main className="relative">{children}</main>
            <Footer />
            <BookingModal />
            <MyBookingsDrawer />
          </LoungeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
