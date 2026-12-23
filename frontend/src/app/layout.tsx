import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Lora({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://endtimewitnessing.com"),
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
    url: "https://endtimewitnessing.com",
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
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
