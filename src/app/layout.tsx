import type { Metadata } from "next";
import { Geist, Anton } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth";
import { Nav } from "@/components/nav";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Anton({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "FORGE Athletic Club | Book classes, manage memberships",
  description:
    "Demo gym booking and membership app: member login, class schedule, booking, and an admin dashboard. Built with Next.js and Supabase.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${display.variable} antialiased`}
    >
      <body className="min-h-screen flex flex-col">
        <AuthProvider>
          <Nav />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-line px-6 py-8 text-sm text-muted">
            FORGE Athletic Club is a portfolio demo. Classes, coaches and prices
            are sample data.
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
