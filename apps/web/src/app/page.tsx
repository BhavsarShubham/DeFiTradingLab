"use client";

import React, { useMemo } from "react";
import { Star, TrendingDown, TrendingUp } from "lucide-react";
import { CandlestickChart } from "@/components/CandlestickChart";
import { OrderTicket } from "@/components/OrderTicket";
import { TerminalBlotter } from "@/components/TerminalBlotter";
import {
  ASSETS,
  formatPct,
  formatUsd,
  generateCandles,
  getAssetBySymbol,
} from "@/lib/market-data";
import { useTrading } from "@/lib/trading-context";

export default function TradeTerminalPage() {
  const {
    selectedSymbol,
    setSelectedSymbol,
    timeframe,
    setTimeframe,
    tickers,
    isInAnyWatchlist,
    watchlists,
    toggleWatchlistSymbol,
  } = useTrading();

  const asset = getAssetBySymbol(selectedSymbol);
  const ticker = tickers[selectedSymbol];
  const livePrice = ticker?.price ?? asset.basePrice;
  const change24h = ticker?.change24hPct ?? 0;

  const candles = useMemo(
    () => generateCandles(selectedSymbol, timeframe, 120),
    [selectedSymbol, timeframe],
  );

  const primaryWatchlistId = watchlists[0]?.id;
  const starred = isInAnyWatchlist(selectedSymbol);

  return (
    <div className="space-y-4">
      {/* Market Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 px-4 py-3">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <select
              aria-label="Select Trading Pair"
              value={selectedSymbol}
              onChange={(e) => setSelectedSymbol(e.target.value)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm font-bold text-zinc-50 outline-none focus:border-emerald-500"
            >
              {ASSETS.map((a) => (
                <option key={a.symbol} value={a.symbol}>
                  {a.symbol}/USD — {a.name}
                </option>
              ))}
            </select>
            {primaryWatchlistId && (
              <button
                type="button"
                title={starred ? "Remove from watchlist" : "Add to watchlist"}
                onClick={() =>
                  toggleWatchlistSymbol(primaryWatchlistId, selectedSymbol)
                }
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-amber-400"
              >
                <Star
                  className={`h-4 w-4 ${
                    starred ? "fill-amber-400 text-amber-400" : ""
                  }`}
                />
              </button>
            )}
          </div>

          <div>
            <div className="font-mono text-xl font-bold tabular-nums text-zinc-50">
              {formatUsd(livePrice)}
            </div>
            <div className="flex items-center gap-1 text-xs">
              {change24h >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
              )}
              <span
                className={`font-mono font-medium tabular-nums ${
                  change24h >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {formatPct(change24h)} (24h)
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <div className="text-[11px] text-zinc-500">24h High</div>
            <div className="font-mono font-medium tabular-nums text-zinc-200">
              {formatUsd(ticker?.high24h ?? livePrice)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-zinc-500">24h Low</div>
            <div className="font-mono font-medium tabular-nums text-zinc-200">
              {formatUsd(ticker?.low24h ?? livePrice)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-zinc-500">24h Volume</div>
            <div className="font-mono font-medium tabular-nums text-zinc-200">
              {formatUsd(ticker?.volume24h ?? 0, true)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-zinc-500">Category</div>
            <div className="font-medium text-emerald-400">{asset.category}</div>
          </div>
        </div>
      </div>

      {/* Main Terminal Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Chart + Blotter */}
        <div className="space-y-4 xl:col-span-9">
          <CandlestickChart
            symbol={selectedSymbol}
            candles={candles}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            livePrice={livePrice}
          />
          <TerminalBlotter />
        </div>

        {/* Right: Order Ticket + Quick Market List */}
        <div className="space-y-4 xl:col-span-3">
          <OrderTicket />

          <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Markets Quick Switch
            </h3>
            <div className="space-y-1">
              {ASSETS.map((a) => {
                const t = tickers[a.symbol];
                const isSelected = a.symbol === selectedSymbol;
                const chg = t?.change24hPct ?? 0;
                return (
                  <button
                    key={a.symbol}
                    type="button"
                    onClick={() => setSelectedSymbol(a.symbol)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      isSelected
                        ? "bg-zinc-800 text-zinc-50 ring-1 ring-zinc-700"
                        : "hover:bg-zinc-800/50 text-zinc-300"
                    }`}
                  >
                    <div>
                      <span className="font-semibold">{a.symbol}</span>
                      <span className="ml-1.5 text-[11px] text-zinc-500">
                        {a.name}
                      </span>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-zinc-100">
                        {formatUsd(t?.price ?? a.basePrice)}
                      </div>
                      <div
                        className={`text-[10px] ${
                          chg >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {formatPct(chg)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
