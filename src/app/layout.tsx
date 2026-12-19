import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "KelasMU — LMS SMK Mamba’ul Ulum", template: "%s · KelasMU" },
  description: "Learning Management System SMK Mamba’ul Ulum Mojokerto",
};
export const viewport: Viewport = { themeColor: "#f7941d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="font-sans min-h-screen">
        {children}
        <Script src="/sakuga/core.js" strategy="afterInteractive" />
        <Script src="/sakuga/kelasmu.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
