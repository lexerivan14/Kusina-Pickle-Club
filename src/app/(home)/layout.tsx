import type { Metadata, Viewport } from "next";
import Script from "next/script";

// Root layout for the marketing home page at /. It is a taste-skill place page:
// the kit in public/assets (system.css, motion, layout, moments) drives the look
// and the hover layer, so this document carries the kit's <html> attributes and
// loads its files as plain stylesheets and modules. The app's own screens use
// the (app) root layout with Tailwind and shadcn/ui.
export const metadata: Metadata = {
  title: "Kusina Pickle Club: pickleball courts in Metro Manila",
  description:
    "Rent one of four pickleball courts by the hour or join an Open Play session. Book online; the club confirms your request.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    title: "Kusina Pickle Club: pickleball courts in Metro Manila",
    description: "Four courts for rent by the hour and Open Play sessions you can join alone.",
    images: ["/share.jpg"],
  },
  twitter: { card: "summary_large_image" },
  other: { "site-kind": "other", "page-type": "place", "page-kind": "place" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

const ENTER = `document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)`;

export default function HomeRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-type="place"
      data-radius="soft"
      data-buttons="solid"
      data-page-mode="short"
      data-motion=""
      suppressHydrationWarning
    >
      <head>
        {/* This root layout serves only "/": the kit stylesheets and fonts load here on purpose. */}
        {/* eslint-disable @next/next/no-page-custom-font, @next/next/no-css-tags */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Semi+Condensed:wght@400;500&display=swap"
        />
        <link rel="stylesheet" href="/assets/system.css" />
        <link rel="stylesheet" href="/assets/ui/cards.css" />
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        <link rel="stylesheet" href="/assets/backgrounds/backgrounds.css" />
        <link rel="stylesheet" href="/assets/layout/layout.css" />
        <link rel="stylesheet" href="/assets/icons/icon.css" />
        <link rel="stylesheet" href="/assets/moments/picture-develops/moment.css" />
        <link rel="stylesheet" href="/home.css" />
        <link rel="modulepreload" href="/assets/moments/moments.js" />
        <link rel="modulepreload" href="/assets/moments/lib.js" />
        <link rel="modulepreload" href="/assets/moments/picture-develops/moment.js" />
        <script dangerouslySetInnerHTML={{ __html: ENTER }} />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Script type="module" src="/assets/system.js" strategy="afterInteractive" />
        <Script type="module" src="/assets/motion/motion.js" strategy="afterInteractive" />
        <Script type="module" src="/assets/layout/layout.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
