import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar/Navbar";
import { Footer } from "@/components/footer/Footer";
import { Providers } from "@/components/providers/SessionProvider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://boardgames.work.gd";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Bored? | Instant Arcade & Multiplayer Games",
  description:
    "Explore quick mini-games, quizzes, logic puzzles, and 1v1 multiplayer duels with instant room codes.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Bored?",
    title: "Bored? | Instant Arcade & Multiplayer Games",
    description:
      "Explore quick mini-games, quizzes, logic puzzles, and 1v1 multiplayer duels with instant room codes.",
    images: ["/logo.png"],
  },
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0C0E13",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`h-full dark antialiased ${plusJakarta.variable} ${geist.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-dvh flex flex-col bg-[#0C0E13] text-[#FFFFFF] selection:bg-[#C1FA38] selection:text-[#0C0E13]"
        suppressHydrationWarning
      >
        <Providers>
          <Navbar />
          <main className="flex-1 flex flex-col w-full min-w-0">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
