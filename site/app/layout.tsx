import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

/* Fonts are self-hosted from the repo: no request to a third party, no
   layout shift, and the site builds with no network access. All OFL.
   Bricolage Grotesque headings, Inter Tight body, JetBrains Mono for labels
   and measured values. */

const sans = localFont({
  src: [{ path: "./fonts/inter-tight-latin-wght-normal.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
});

const display = localFont({
  src: [{ path: "./fonts/bricolage-grotesque-latin-wght-normal.woff2", weight: "200 800", style: "normal" }],
  variable: "--font-display",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
});

const mono = localFont({
  src: [{ path: "./fonts/jetbrains-mono-latin-wght-normal.woff2", weight: "100 800", style: "normal" }],
  variable: "--font-mono",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "AAHAR — freshness measured inside the vessel",
  description:
    "AAHAR is an insertable food-grade probe that reads impedance, pH and temperature at randomised depths inside cooked food, and writes every reading to a tamper-evident log.",
  openGraph: {
    title: "AAHAR — freshness measured inside the vessel",
    description:
      "An insertable food-grade probe for institutional kitchens. Reads impedance, pH and temperature inside the food, not on the surface.",
    type: "website",
    siteName: "AAHAR",
  },
  twitter: {
    card: "summary_large_image",
    title: "AAHAR — freshness measured inside the vessel",
    description:
      "An insertable food-grade probe for institutional kitchens. Reads impedance, pH and temperature inside the food, not on the surface.",
  },
};

export const viewport: Viewport = {
  themeColor: "#131313",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
