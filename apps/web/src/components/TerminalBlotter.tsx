"use client";

import React, { useState } from "react";
import { formatPct, formatQty, formatUsd } from "@/lib/market-data";
import { useTrading } from "@/lib/trading-context";

type BlotterTab = "positions" | "trades" | "orders";

export function TerminalBlotter() {
  const { activePortfolio, tickers, setSelectedSymbol } = useTrading();
  const [tab, setTab] = useState<BlotterTab>("positions");

  return (
    <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50">
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-2">
        <div className="flex items-center gap-1">
          {(
            [
              {
                id: "positions",
                label: `Open Positions (${activePortfolio.balances.length})`,
              },
              {
                id: "trades",
                label: `Trade History (${activePortfolio.trades.length})`,
              },
              {
                id: "orders",
                label: `Orders (${activePortfolio.orders.length})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                tab === item.id
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        {tab === "positions" && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800/60 text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-2.5">Asset</th>
                <th className="px-4 py-2.5 text-right">Quantity</th>
                <th className="px-4 py-2.5 text-right">Avg Cost</th>
                <th className="px-4 py-2.5 text-right">Mark Price</th>
                <th className="px-4 py-2.5 text-right">Market Value</th>
                <th className="px-4 py-2.5 text-right">Unrealized PnL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {activePortfolio.balances.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No open positions. Place a paper BUY order to open a position.
                  </td>
                </tr>
              ) : (
                activePortfolio.balances.map((pos) => {
                  const mark = tickers[pos.assetSymbol]?.price ?? pos.avgCostBasis;
                  const value = pos.quantity * mark;
                  const pnl = (mark - pos.avgCostBasis) * pos.quantity;
                  const pnlPct =
                    pos.avgCostBasis > 0
                      ? ((mark - pos.avgCostBasis) / pos.avgCostBasis) * 100
                      : 0;
                  return (
                    <tr
                      key={pos.assetSymbol}
                      onClick={() => setSelectedSymbol(pos.assetSymbol)}
                      className="cursor-pointer transition hover:bg-zinc-800/40"
                    >
                      <td className="px-4 py-2.5 font-semibold text-zinc-100">
                        {pos.assetSymbol}/USD
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-200">
                        {formatQty(pos.quantity)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-400">
                        {formatUsd(pos.avgCostBasis)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-200">
                        {formatUsd(mark)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-100">
                        {formatUsd(value)}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-medium tabular-nums ${
                          pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {pnl >= 0 ? "+" : ""}
                        {formatUsd(pnl)} ({formatPct(pnlPct)})
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}

        {tab === "trades" && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800/60 text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Asset</th>
                <th className="px-4 py-2.5">Side</th>
                <th className="px-4 py-2.5 text-right">Qty</th>
                <th className="px-4 py-2.5 text-right">Exec Price</th>
                <th className="px-4 py-2.5 text-right">Fee</th>
                <th className="px-4 py-2.5 text-right">Total</th>
                <th className="px-4 py-2.5 text-right">Realized PnL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {activePortfolio.trades.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No executed paper trades yet.
                  </td>
                </tr>
              ) : (
                activePortfolio.trades.map((tr) => (
                  <tr key={tr.id} className="hover:bg-zinc-800/30">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-400">
                      {new Date(tr.executedAt).toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-zinc-100">
                      {tr.assetSymbol}/USD
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          tr.side === "BUY"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        {tr.side}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-200">
                      {formatQty(tr.quantity)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-300">
                      {formatUsd(tr.executionPrice)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-400">
                      {formatUsd(tr.fee)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-100">
                      {formatUsd(tr.totalValue)}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                        tr.realizedPnl === null
                          ? "text-zinc-500"
                          : tr.realizedPnl >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                      }`}
                    >
                      {tr.realizedPnl === null
                        ? "—"
                        : `${tr.realizedPnl >= 0 ? "+" : ""}${formatUsd(tr.realizedPnl)}`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === "orders" && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800/60 text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Order ID</th>
                <th className="px-4 py-2.5">Asset</th>
                <th className="px-4 py-2.5">Side</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5 text-right">Qty</th>
                <th className="px-4 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {activePortfolio.orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No orders submitted yet.
                  </td>
                </tr>
              ) : (
                activePortfolio.orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-zinc-800/30">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-400">
                      {new Date(ord.createdAt).toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-500">
                      {ord.id}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-zinc-100">
                      {ord.assetSymbol}/USD
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          ord.side === "BUY"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        {ord.side}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-400">
                      {ord.orderType}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-zinc-200">
                      {formatQty(ord.quantity)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                        {ord.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
