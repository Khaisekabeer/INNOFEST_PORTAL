import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import "./globals.css";
import ToasterClient from "@/components/ToasterClient";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Innofest Portal",
  description: "Registration and management for Innofest 2025",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  let isAdmin = false;
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    isAdmin = profile?.role === "admin";
  }

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-white text-black`}>
        <header className="border-b border-zinc-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <nav className="container py-3 flex items-center justify-between">
            <Link href="/" className="text-lg font-semibold">Innofest 2025</Link>
            <div className="flex items-center gap-6 text-sm">
              <Link href="/" className="btn btn-ghost">Home</Link>
              <Link href="/dashboard" className="btn btn-ghost">Dashboard</Link>
              {isAdmin && <Link href="/admin" className="btn btn-ghost">Admin</Link>}
              {user ? (
                <Link href="/auth/sign-out" className="btn btn-primary">Sign out</Link>
              ) : (
                <Link href="/auth/sign-in" className="btn btn-ghost">Sign in</Link>
              )}
            </div>
          </nav>
        </header>
        <main className="container py-8">
          {children}
        </main>
        <ToasterClient />
      </body>
    </html>
  );
}
