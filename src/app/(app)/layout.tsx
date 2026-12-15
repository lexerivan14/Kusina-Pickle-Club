import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Semi_Condensed, Newsreader } from "next/font/google";
import "../globals.css";
import { ToastProvider } from "@/components/toast";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const barlowSemi = Barlow_Semi_Condensed({
  variable: "--font-barlow-semi",
  subsets: ["latin"],
  weight: ["500", "600"],
});

// Serif for the home page's title, pull lines and large type.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: { default: "Kusina Pickle Club", template: "%s · Kusina Pickle Club" },
  description: "Book pickleball courts and join Open Play sessions in Metro Manila.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

// Root layout for every route: the home page, public listings, auth, player and admin screens.
export default function AppRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowSemi.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
