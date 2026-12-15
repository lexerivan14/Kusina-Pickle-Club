import type { Metadata } from "next";
import Link from "next/link";
import { Barlow, Barlow_Semi_Condensed } from "next/font/google";
import { Mark } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import "./globals.css";

// The app has two root layouts ((home) and (app)), so unmatched URLs get this page.
const barlow = Barlow({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500"] });
const barlowSemi = Barlow_Semi_Condensed({ variable: "--font-barlow-semi", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "Page not found · Kusina Pickle Club",
  description: "This page does not exist.",
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowSemi.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-5 px-6 py-24">
          <Mark className="size-8" />
          <h1 className="font-display text-4xl font-medium tracking-tight">This page is out of bounds</h1>
          <p className="text-muted-foreground">
            The link may be old, or the court or session was removed. Start from the home page or the court list.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/venues" className={buttonVariants()}>
              See the courts
            </Link>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Go to the home page
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
