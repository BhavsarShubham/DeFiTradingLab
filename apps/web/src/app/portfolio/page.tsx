"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RotateCcw, ArrowRight } from "lucide-react";
import { formatPct, formatQty, formatUsd } from "@/lib/market-data";
import { useTrading } from "@/lib/trading-context";

const ALLOCATION_COLORS = [
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
];

export default function PortfolioPage() {
  const router = useRouter();
  const {
    activePortfolio,
    tickers,
    portfolioEquity,
    portfolioUnrealizedPnl,
    portfolioRealizedPnl,
    createPortfolio,
    resetPortfolio,
    setSelectedSymbol,
  } = useTrading();

  const [newName, setNewName] = useState("");
  const [newBalance, setNewBalance] = useState("25000");

  const investedValue = portfolioEquity - activePortfolio.cashBalance;
  const totalReturnPct =
    activePortfolio.initialBalance > 0
      ? ((portfolioEquity - activePortfolio.initialBalance) /
          activePortfolio.initialBalance) *
        100
      : 0;

  const allocationSlices = [
    {
      label: "Cash (USD)",
      value: activePortfolio.cashBalance,
      color: "bg-zinc-600",
    },
    ...activePortfolio.balances.map((b, idx) => ({
      label: b.assetSymbol,
      value: b.quantity * (tickers[b.assetSymbol]?.price ?? b.avgCostBasis),
      color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
    })),
  ].filter((s) => s.value > 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createPortfolio(newName, Number(newBalance));
    setNewName("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-50">
            {activePortfolio.name}
          </h1>
          <p className="text-xs text-zinc-400">
            Paper portfolio accounting, cost-basis tracking, and PnL breakdown.
          </p>
        </div>

        <button
          type="button"
          onClick={() => resetPortfolio(activePortfolio.id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to {formatUsd(activePortfolio.initialBalance)}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Total Equity</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-50">
            {formatUsd(portfolioEquity)}
          </div>
          <div
            className={`mt-1 font-mono text-xs tabular-nums ${
              totalReturnPct >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {formatPct(totalReturnPct)} vs initial
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Available Cash</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-50">
            {formatUsd(activePortfolio.cashBalance)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {portfolioEquity > 0
              ? `${((activePortfolio.cashBalance / portfolioEquity) * 100).toFixed(1)}% of equity`
              : "0%"}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Invested Value</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-50">
            {formatUsd(investedValue)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {activePortfolio.balances.length} active positions
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Unrealized PnL</div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              portfolioUnrealizedPnl >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {portfolioUnrealizedPnl >= 0 ? "+" : ""}
            {formatUsd(portfolioUnrealizedPnl)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Mark-to-market</div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Realized PnL</div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              portfolioRealizedPnl >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {portfolioRealizedPnl >= 0 ? "+" : ""}
            {formatUsd(portfolioRealizedPnl)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {activePortfolio.trades.length} total trades
          </div>
        </div>
      </div>

      {/* Allocation Bar */}
      <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
        <h2 className="mb-3 text-sm font-semibold text-zinc-100">
          Asset Allocation
        </h2>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-zinc-800">
          {allocationSlices.map((slice) => {
            const pct =
              portfolioEquity > 0 ? (slice.value / portfolioEquity) * 100 : 0;
            return (
              <div
                key={slice.label}
                style={{ width: `${pct}%` }}
                className={slice.color}
                title={`${slice.label}: ${pct.toFixed(1)}%`}
              />
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs">
          {allocationSlices.map((slice) => {
            const pct =
              portfolioEquity > 0 ? (slice.value / portfolioEquity) * 100 : 0;
            return (
              <div key={slice.label} className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${slice.color}`} />
                <span className="font-medium text-zinc-200">{slice.label}</span>
                <span className="font-mono text-zinc-400">
                  {pct.toFixed(1)}% ({formatUsd(slice.value)})
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Holdings & Create Portfolio */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 lg:col-span-8">
          <div className="border-b border-zinc-800/80 px-4 py-3">
            <h2 className="text-sm font-semibold text-zinc-100">Holdings</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800/60 text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5">Asset</th>
                  <th className="px-4 py-2.5 text-right">Quantity</th>
                  <th className="px-4 py-2.5 text-right">Avg Cost</th>
                  <th className="px-4 py-2.5 text-right">Market Value</th>
                  <th className="px-4 py-2.5 text-right">Unrealized PnL</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {activePortfolio.balances.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-zinc-500"
                    >
                      No holdings yet. Go to the Trade Terminal to open a position.
                    </td>
                  </tr>
                ) : (
                  activePortfolio.balances.map((b) => {
                    const mark = tickers[b.assetSymbol]?.price ?? b.avgCostBasis;
                    const value = b.quantity * mark;
                    const pnl = (mark - b.avgCostBasis) * b.quantity;
                    return (
                      <tr key={b.assetSymbol} className="hover:bg-zinc-800/30">
                        <td className="px-4 py-3 font-semibold text-zinc-100">
                          {b.assetSymbol}/USD
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-200">
                          {formatQty(b.quantity)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-400">
                          {formatUsd(b.avgCostBasis)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-100">
                          {formatUsd(value)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono tabular-nums ${
                            pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {pnl >= 0 ? "+" : ""}
                          {formatUsd(pnl)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSymbol(b.assetSymbol);
                              router.push("/");
                            }}
                            className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
                          >
                            Trade <ArrowRight className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4 lg:col-span-4">
          <h2 className="mb-1 text-sm font-semibold text-zinc-100">
            Create Paper Portfolio
          </h2>
          <p className="mb-4 text-xs text-zinc-400">
            Spin up a separate simulated fund to test strategies independently.
          </p>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Portfolio Name
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Momentum Alpha Fund"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Initial Balance (USD)
              </label>
              <input
                type="number"
                min="100"
                step="100"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Portfolio
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
