import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

// Interface type: Inter, chosen for legibility on phones (parents reading OTP screens,
// managers marking registers in a hall).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Display type: bold condensed headings and figures, as in the Modern Dojo reference.
const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HEIAN Karate School · Kolkata",
    template: "%s | HEIAN Karate School",
  },
  description:
    "Traditional Shotokan karate for children and young people at three Kolkata centres: Dum Dum, Lake Town and Salt Lake.",
};

export const viewport: Viewport = {
  themeColor: "#fff9f0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${barlow.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
