import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import GlobalUi from "@/components/global-ui";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "Busio", template: "%s · Busio" },
  description: "The digital headquarters for every business.",
};
export const viewport: Viewport = { themeColor: "#0a1428", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
        <Toaster position="top-center" richColors closeButton theme="system" />
        <Suspense fallback={null}><GlobalUi /></Suspense>
      </body>
    </html>
  );
}
