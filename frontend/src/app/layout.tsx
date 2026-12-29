import type { Metadata } from "next";
import localFont from "next/font/local";
import { SITE_URL } from "@/lib/api";
import "./globals.css";
import "./editor-fonts.css";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

const playfair = localFont({
  src: [
    { path: "./fonts/lora-latin.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/lora-italic-latin.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "EndtimeWitness | Biblical Tracts & Christian Reflections",
    template: "%s | EndtimeWitness",
  },
  description:
    "Read biblical tracts and Christian reflections on Scripture, faith, readiness, and hope. Explore thoughtful Bible writing from EndtimeWitness.",
  applicationName: "EndtimeWitness",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "EndtimeWitness",
    title: "EndtimeWitness | Biblical Tracts & Christian Reflections",
    description:
      "Read biblical tracts and Christian reflections on Scripture, faith, readiness, and hope.",
    url: SITE_URL,
    images: [{ url: "/images/brand-social-preview.png", width: 1200, height: 630, alt: "EndtimeWitness — Biblical tracts and Christian reflections" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EndtimeWitness | Biblical Tracts & Christian Reflections",
    description:
      "Read biblical tracts and Christian reflections on Scripture, faith, readiness, and hope.",
    images: ["/images/brand-social-preview.png"],
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  icons: {
    icon: "/images/brand-favicon.png",
    shortcut: "/images/brand-favicon.png",
    apple: "/images/brand-app-icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-full flex flex-col">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
