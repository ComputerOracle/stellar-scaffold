/**
 * Root layout component for the Stellar Scaffold frontend
 * Provides global configuration and styling
 */

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stellar Scaffold - Soroban Developer Dashboard",
  description:
    "A comprehensive, developer-focused boilerplate kit for building and testing Soroban smart contracts",
  keywords: ["Stellar", "Soroban", "Web3", "Smart Contracts", "Blockchain"],
  viewport: "width=device-width, initial-scale=1.0",
  openGraph: {
    title: "Stellar Scaffold",
    description: "Build and test Soroban smart contracts with ease",
    type: "website",
  },
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
      </head>
      <body className="bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
