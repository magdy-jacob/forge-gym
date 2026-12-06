import type { Metadata } from "next";
import { Geist, Anton } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth";
import { BrandAssets } from "@/components/brand-assets";
import { Nav } from "@/components/nav";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Anton({ variable: "--font-display", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000"),
  ),
  title: "FORGE Athletic Club | Book classes, manage memberships",
  description:
    "Demo gym booking and membership app: member login, class schedule, booking, and an admin dashboard. Built with Next.js and Supabase.",
  openGraph: {
    title: "FORGE Athletic Club",
    description: "Strength, boxing, HIIT and mobility on one schedule. Book a class, manage your membership.",
    images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "FORGE Athletic Club" }],
  },
  twitter: { card: "summary_large_image", images: ["/brand/og.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${display.variable} antialiased`}>
      <body className="min-h-screen flex flex-col">
        <BrandAssets />
        <AuthProvider>
          <Nav />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-line px-6 py-8 text-sm text-muted">
            FORGE Athletic Club is a portfolio demo. Classes, coaches and prices are sample data.
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
