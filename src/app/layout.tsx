import type { Metadata, Viewport } from "next";
import { heading, body } from "./fonts";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Vedyana — Pure Ayurvedic Herbs, Pharmacy-Grade Care",
    template: "%s | Vedyana",
  },
  description:
    "Authentic Ayurvedic herbal products, cleaned, sorted and hygienically packed with pharmacy-grade care. Free shipping on prepaid orders. Cash on delivery across India.",
  applicationName: "Vedyana",
  openGraph: { type: "website", locale: "en_IN", siteName: "Vedyana" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fbf7ef",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={`${heading.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
