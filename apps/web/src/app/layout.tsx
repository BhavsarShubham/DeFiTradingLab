import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { AuthProvider } from "@/lib/auth-context";
import { TradingProvider } from "@/lib/trading-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeFi Trading Lab — Paper Trading & Quant Platform",
  description:
    "Cryptocurrency paper-trading simulator, portfolio accounting, and quantitative analytics platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <AuthProvider>
          <TradingProvider>
            <AppShell>{children}</AppShell>
          </TradingProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
