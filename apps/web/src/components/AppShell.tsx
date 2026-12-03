"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Briefcase,
  CandlestickChart,
  ChevronDown,
  FlaskConical,
  Globe,
  ShieldAlert,
} from "lucide-react";
import { formatUsd } from "@/lib/market-data";
import { useTrading } from "@/lib/trading-context";
import { WalletAuthButton } from "./WalletAuthButton";

const NAV_ITEMS = [
  { href: "/", label: "Trade", icon: CandlestickChart },
  { href: "/portfolio", label: "Portfolio", icon: Briefcase },
  { href: "/markets", label: "Markets", icon: Globe },
  { href: "/quant", label: "Quant Lab", icon: FlaskConical },
  { href: "/system", label: "System", icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    portfolios,
    activePortfolio,
    selectPortfolio,
    portfolioEquity,
    portfolioUnrealizedPnl,
  } = useTrading();

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand + Nav */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/40">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="leading-tight">
                <span className="text-sm font-bold tracking-tight text-zinc-50">
                  DeFi Trading Lab
                </span>
                <span className="hidden text-[10px] font-medium uppercase tracking-widest text-emerald-400/90 sm:block">
                  Quant &amp; Paper Terminal
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-zinc-800/90 text-zinc-50 ring-1 ring-zinc-700"
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Status & Portfolio */}
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 lg:flex">
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Total Equity
                </div>
                <div className="font-mono text-xs font-semibold tabular-nums text-zinc-100">
                  {formatUsd(portfolioEquity)}
                </div>
              </div>
              <div className="h-5 w-px bg-zinc-800" />
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Unrealized PnL
                </div>
                <div
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    portfolioUnrealizedPnl >= 0
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {portfolioUnrealizedPnl >= 0 ? "+" : ""}
                  {formatUsd(portfolioUnrealizedPnl)}
                </div>
              </div>
            </div>

            <div className="relative">
              <select
                aria-label="Active Portfolio"
                value={activePortfolio.id}
                onChange={(e) => selectPortfolio(e.target.value)}
                className="appearance-none rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 pl-3 pr-8 text-xs font-medium text-zinc-200 outline-none transition hover:border-zinc-700 focus:border-emerald-500"
              >
                {portfolios.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            </div>

            <span className="hidden items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 sm:inline-flex">
              <ShieldAlert className="h-3 w-3" />
              PAPER MODE
            </span>

            <WalletAuthButton />
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-zinc-800/60 px-4 py-1.5 md:hidden">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  isActive
                    ? "bg-zinc-800 text-zinc-50"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-4 sm:px-6">
        {children}
      </main>
    </div>
  );
}
