import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar/Navbar";
import { Footer } from "@/components/footer/Footer";
import { Providers } from "@/components/providers/SessionProvider";
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, canonicalUrl } from "@/lib/seo";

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

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Bored? Play Free Online Games with Friends",
  description:
    "Find quick, free browser games on Bored? Play puzzles, quizzes, arcade challenges, and multiplayer games with friends. Pick a game and start playing.",
  alternates: {
    canonical: canonicalUrl("/"),
  },
  openGraph: {
    type: "website",
    url: canonicalUrl("/"),
    siteName: SITE_NAME,
    title: "Bored? Play Free Online Games with Friends",
    description:
      "Find quick, free browser games on Bored? Play puzzles, quizzes, arcade challenges, and multiplayer games with friends. Pick a game and start playing.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 675,
        alt: "Bored? Free Online Browser Games",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bored? Play Free Online Games with Friends",
    description:
      "Find quick, free browser games on Bored? Play puzzles, quizzes, arcade challenges, and multiplayer games with friends.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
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
