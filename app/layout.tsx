import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  icons: {
    icon: [{ url: "/favicon.ico", type: "image/x-icon", sizes: "32x32" }],
    shortcut: "/favicon.ico",
  },
  robots: { index: true, follow: true },
  title: "Satta of King — Results & Historical Charts",
  description:
    "A clean, mobile-friendly information portal for daily game results, timings and historical charts.",
  verification: {
    google: "tdHEjWfs3nL9Qg8iKgZ1x42DiMPLPY1q_bkM9Zz9tL4",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={roboto.variable}>{children}</body>
    </html>
  );
}
