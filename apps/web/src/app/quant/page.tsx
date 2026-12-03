"use client";

import React, { useMemo, useState } from "react";
import {
  ASSETS,
  calculateQuantMetrics,
  formatPct,
  formatUsd,
  generateCandles,
  runStrategyBacktest,
} from "@/lib/market-data";
import type { Timeframe } from "@/lib/types";

const TIMEFRAMES: Timeframe[] = ["15m", "1h", "4h", "1d"];

export default function QuantLabPage() {
  const [symbol, setSymbol] = useState("BTC");
  const [timeframe, setTimeframe] = useState<Timeframe>("1h");
  const [strategy, setStrategy] = useState<
    "SMA_CROSSOVER" | "RSI_MEAN_REVERSION"
  >("SMA_CROSSOVER");

  const candles = useMemo(
    () => generateCandles(symbol, timeframe, 160),
    [symbol, timeframe],
  );

  const metrics = useMemo(
    () => calculateQuantMetrics(candles, timeframe),
    [candles, timeframe],
  );

  const backtest = useMemo(
    () => runStrategyBacktest(candles, strategy, 10_000),
    [candles, strategy],
  );

  // Equity curve SVG coordinates
  const eqPoints = useMemo(() => {
    const curve = backtest.equityCurve;
    if (curve.length < 2) return "";
    const minEq = Math.min(...curve.map((c) => c.equity));
    const maxEq = Math.max(...curve.map((c) => c.equity));
    const range = maxEq - minEq || 1;
    const w = 720;
    const h = 180;
    return curve
      .map((pt, i) => {
        const x = (i / (curve.length - 1)) * w;
        const y = h - ((pt.equity - minEq) / range) * (h - 20) - 10;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [backtest.equityCurve]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-50">
            Quantitative Analytics &amp; Strategy Lab
          </h1>
          <p className="text-xs text-zinc-400">
            Risk metrics, technical indicators, and historical OHLCV strategy backtesting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Quant Asset"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-100 outline-none focus:border-emerald-500"
          >
            {ASSETS.map((a) => (
              <option key={a.symbol} value={a.symbol}>
                {a.symbol}/USD
              </option>
            ))}
          </select>

          <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  timeframe === tf
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Risk & Indicator Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Trend Signal</div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                metrics.trendSignal === "BULLISH"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : metrics.trendSignal === "BEARISH"
                    ? "bg-rose-500/15 text-rose-400"
                    : "bg-zinc-800 text-zinc-300"
              }`}
            >
              {metrics.trendSignal}
            </span>
          </div>
          <div className="mt-2 font-mono text-[11px] text-zinc-500">
            SMA20: {formatUsd(metrics.sma20)} | EMA50: {formatUsd(metrics.ema50)}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Annualized Volatility</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-50">
            {metrics.annualizedVolatilityPct.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            BB Width: {metrics.bollingerWidthPct.toFixed(2)}%
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Sharpe Ratio (Est.)</div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              metrics.sharpeRatio >= 1
                ? "text-emerald-400"
                : metrics.sharpeRatio < 0
                  ? "text-rose-400"
                  : "text-zinc-100"
            }`}
          >
            {metrics.sharpeRatio.toFixed(2)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            Max Drawdown: -{metrics.maxDrawdownPct.toFixed(2)}%
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">RSI (14) &amp; MACD</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-50">
            {metrics.rsi14.toFixed(1)}
          </div>
          <div className="mt-1 font-mono text-[11px] text-zinc-400">
            MACD: {metrics.macd.toFixed(2)} (Sig: {metrics.macdSignal.toFixed(2)})
          </div>
        </div>
      </div>

      {/* Strategy Backtester */}
      <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Strategy Backtester ({backtest.strategyName})
            </h2>
            <p className="text-xs text-zinc-400">
              Simulated $10,000 initial capital over {candles.length} candles (0.10% fee).
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStrategy("SMA_CROSSOVER")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                strategy === "SMA_CROSSOVER"
                  ? "bg-emerald-500 text-zinc-950"
                  : "border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              SMA (9/21) Crossover
            </button>
            <button
              type="button"
              onClick={() => setStrategy("RSI_MEAN_REVERSION")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                strategy === "RSI_MEAN_REVERSION"
                  ? "bg-emerald-500 text-zinc-950"
                  : "border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              RSI Mean Reversion
            </button>
          </div>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <div className="text-[11px] text-zinc-500">Final Equity</div>
            <div className="font-mono text-base font-bold tabular-nums text-zinc-100">
              {formatUsd(backtest.finalEquity)}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <div className="text-[11px] text-zinc-500">Total Return</div>
            <div
              className={`font-mono text-base font-bold tabular-nums ${
                backtest.totalReturnPct >= 0
                  ? "text-emerald-400"
                  : "text-rose-400"
              }`}
            >
              {formatPct(backtest.totalReturnPct)}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <div className="text-[11px] text-zinc-500">Win Rate</div>
            <div className="font-mono text-base font-bold tabular-nums text-zinc-100">
              {backtest.winRatePct.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
            <div className="text-[11px] text-zinc-500">Signals / Max DD</div>
            <div className="font-mono text-base font-bold tabular-nums text-zinc-100">
              {backtest.tradeCount} / -{backtest.maxDrawdownPct.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3">
          <svg viewBox="0 0 720 180" className="h-44 w-full">
            <polyline
              fill="none"
              stroke={backtest.totalReturnPct >= 0 ? "#10b981" : "#f43f5e"}
              strokeWidth="2"
              points={eqPoints}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
