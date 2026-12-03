"use client";

import React, { useMemo, useState } from "react";
import {
  calculateBollingerBands,
  calculateEMA,
  calculateRSI,
  calculateSMA,
  formatUsd,
} from "@/lib/market-data";
import type { MarketCandle, Timeframe } from "@/lib/types";

interface CandlestickChartProps {
  symbol: string;
  candles: MarketCandle[];
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  livePrice: number;
}

const TIMEFRAMES: Timeframe[] = ["1m", "5m", "15m", "1h", "4h", "1d"];

export function CandlestickChart({
  symbol,
  candles,
  timeframe,
  onTimeframeChange,
  livePrice,
}: CandlestickChartProps) {
  const [showSma20, setShowSma20] = useState(true);
  const [showEma50, setShowEma50] = useState(true);
  const [showBollinger, setShowBollinger] = useState(false);
  const [showRsi, setShowRsi] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Merge livePrice into the last candle
  const displayCandles = useMemo(() => {
    if (candles.length === 0) return [];
    const copy = candles.slice(-80);
    const last = copy[copy.length - 1];
    copy[copy.length - 1] = {
      ...last,
      close: livePrice,
      high: Math.max(last.high, livePrice),
      low: Math.min(last.low, livePrice),
    };
    return copy;
  }, [candles, livePrice]);

  const closes = useMemo(
    () => displayCandles.map((c) => c.close),
    [displayCandles],
  );
  const sma20 = useMemo(() => calculateSMA(closes, 20), [closes]);
  const ema50 = useMemo(() => calculateEMA(closes, 50), [closes]);
  const bollinger = useMemo(
    () => calculateBollingerBands(closes, 20, 2),
    [closes],
  );
  const rsi14 = useMemo(() => calculateRSI(closes, 14), [closes]);

  const width = 920;
  const priceHeight = showRsi ? 320 : 410;
  const rsiHeight = showRsi ? 95 : 0;
  const totalHeight = priceHeight + rsiHeight + 28;
  const padLeft = 12;
  const padRight = 74;
  const padTop = 14;
  const chartW = width - padLeft - padRight;

  const { minPrice, maxPrice, maxVol } = useMemo(() => {
    if (displayCandles.length === 0) {
      return { minPrice: 0, maxPrice: 1, maxVol: 1 };
    }
    let minP = Infinity;
    let maxP = -Infinity;
    let maxV = 0;
    displayCandles.forEach((c, idx) => {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
      if (c.volume > maxV) maxV = c.volume;
      if (showBollinger) {
        const up = bollinger.upper[idx];
        const lo = bollinger.lower[idx];
        if (up !== null && up > maxP) maxP = up;
        if (lo !== null && lo < minP) minP = lo;
      }
    });
    const pad = (maxP - minP) * 0.08 || maxP * 0.02;
    return { minPrice: minP - pad, maxPrice: maxP + pad, maxVol: maxV || 1 };
  }, [displayCandles, showBollinger, bollinger]);

  const priceToY = (p: number) => {
    const ratio = (p - minPrice) / Math.max(1e-9, maxPrice - minPrice);
    return padTop + (1 - ratio) * (priceHeight - padTop - 24);
  };

  const stepX =
    displayCandles.length > 0 ? chartW / displayCandles.length : 10;
  const candleW = Math.max(3, Math.min(10, stepX * 0.65));

  const buildLinePath = (series: (number | null)[]) => {
    let d = "";
    let started = false;
    series.forEach((val, i) => {
      if (val === null) return;
      const x = padLeft + i * stepX + stepX / 2;
      const y = priceToY(val);
      if (!started) {
        d += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        started = true;
      } else {
        d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
    });
    return d;
  };

  const activeIdx =
    hoverIdx !== null && hoverIdx < displayCandles.length
      ? hoverIdx
      : displayCandles.length - 1;
  const activeCandle = displayCandles[activeIdx];
  const activeRsi = rsi14[activeIdx];

  const priceTicks = useMemo(() => {
    const ticks = 5;
    const arr: number[] = [];
    for (let i = 0; i <= ticks; i++) {
      arr.push(minPrice + ((maxPrice - minPrice) * i) / ticks);
    }
    return arr;
  }, [minPrice, maxPrice]);

  return (
    <div className="flex flex-col rounded-xl border border-zinc-800/90 bg-zinc-900/50">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-2.5">
        <div className="flex items-center gap-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => onTimeframeChange(tf)}
              className={`rounded px-2 py-1 text-xs font-medium transition ${
                timeframe === tf
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setShowSma20((v) => !v)}
            className={`rounded px-2 py-1 font-medium transition ${
              showSma20
                ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            SMA 20
          </button>
          <button
            type="button"
            onClick={() => setShowEma50((v) => !v)}
            className={`rounded px-2 py-1 font-medium transition ${
              showEma50
                ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            EMA 50
          </button>
          <button
            type="button"
            onClick={() => setShowBollinger((v) => !v)}
            className={`rounded px-2 py-1 font-medium transition ${
              showBollinger
                ? "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Bollinger
          </button>
          <button
            type="button"
            onClick={() => setShowRsi((v) => !v)}
            className={`rounded px-2 py-1 font-medium transition ${
              showRsi
                ? "bg-zinc-800 text-zinc-200 ring-1 ring-zinc-700"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            RSI 14
          </button>
        </div>
      </div>

      {/* OHLCV Readout */}
      {activeCandle && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-zinc-800/50 bg-zinc-950/40 px-4 py-1.5 font-mono text-[11px] tabular-nums text-zinc-400">
          <span className="font-sans font-semibold text-zinc-200">
            {symbol}/USD
          </span>
          <span>
            O:{" "}
            <strong className="text-zinc-200">
              {formatUsd(activeCandle.open)}
            </strong>
          </span>
          <span>
            H:{" "}
            <strong className="text-emerald-400">
              {formatUsd(activeCandle.high)}
            </strong>
          </span>
          <span>
            L:{" "}
            <strong className="text-rose-400">
              {formatUsd(activeCandle.low)}
            </strong>
          </span>
          <span>
            C:{" "}
            <strong
              className={
                activeCandle.close >= activeCandle.open
                  ? "text-emerald-400"
                  : "text-rose-400"
              }
            >
              {formatUsd(activeCandle.close)}
            </strong>
          </span>
          <span>
            Vol:{" "}
            <strong className="text-zinc-300">
              {activeCandle.volume.toFixed(1)}
            </strong>
          </span>
          {showRsi && activeRsi !== null && (
            <span>
              RSI(14):{" "}
              <strong
                className={
                  activeRsi > 70
                    ? "text-rose-400"
                    : activeRsi < 30
                      ? "text-emerald-400"
                      : "text-zinc-200"
                }
              >
                {activeRsi.toFixed(1)}
              </strong>
            </span>
          )}
        </div>
      )}

      {/* SVG Canvas */}
      <div className="relative w-full overflow-hidden p-2">
        <svg
          viewBox={`0 0 ${width} ${totalHeight}`}
          className="h-auto w-full select-none"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * width;
            const idx = Math.floor((relX - padLeft) / stepX);
            if (idx >= 0 && idx < displayCandles.length) {
              setHoverIdx(idx);
            } else {
              setHoverIdx(null);
            }
          }}
        >
          {/* Horizontal gridlines & right axis */}
          {priceTicks.map((tick, i) => {
            const y = priceToY(tick);
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#27272a"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
                <text
                  x={width - padRight + 6}
                  y={y + 3}
                  fill="#71717a"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {tick >= 1000
                    ? tick.toFixed(0)
                    : tick >= 10
                      ? tick.toFixed(2)
                      : tick.toFixed(4)}
                </text>
              </g>
            );
          })}

          {/* Volume Bars */}
          {displayCandles.map((c, i) => {
            const x = padLeft + i * stepX + (stepX - candleW) / 2;
            const volH = (c.volume / maxVol) * 44;
            const y = priceHeight - 4 - volH;
            const isUp = c.close >= c.open;
            return (
              <rect
                key={`vol-${c.timestamp}`}
                x={x}
                y={y}
                width={candleW}
                height={volH}
                fill={isUp ? "rgba(16,185,129,0.22)" : "rgba(244,63,94,0.22)"}
                rx={1}
              />
            );
          })}

          {/* Bollinger Bands */}
          {showBollinger && (
            <>
              <path
                d={buildLinePath(bollinger.upper)}
                fill="none"
                stroke="#a78bfa"
                strokeWidth={1.1}
                strokeDasharray="4 3"
                opacity={0.75}
              />
              <path
                d={buildLinePath(bollinger.lower)}
                fill="none"
                stroke="#a78bfa"
                strokeWidth={1.1}
                strokeDasharray="4 3"
                opacity={0.75}
              />
            </>
          )}

          {/* SMA 20 */}
          {showSma20 && (
            <path
              d={buildLinePath(sma20)}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={1.5}
              opacity={0.9}
            />
          )}

          {/* EMA 50 */}
          {showEma50 && (
            <path
              d={buildLinePath(ema50)}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={1.5}
              opacity={0.9}
            />
          )}

          {/* Candlesticks */}
          {displayCandles.map((c, i) => {
            const centerX = padLeft + i * stepX + stepX / 2;
            const yHigh = priceToY(c.high);
            const yLow = priceToY(c.low);
            const yOpen = priceToY(c.open);
            const yClose = priceToY(c.close);
            const isUp = c.close >= c.open;
            const color = isUp ? "#10b981" : "#f43f5e";
            const bodyTop = Math.min(yOpen, yClose);
            const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));

            return (
              <g key={c.timestamp}>
                <line
                  x1={centerX}
                  y1={yHigh}
                  x2={centerX}
                  y2={yLow}
                  stroke={color}
                  strokeWidth={1.2}
                />
                <rect
                  x={centerX - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyH}
                  fill={color}
                  rx={1}
                />
              </g>
            );
          })}

          {/* Live Price Line */}
          {(() => {
            const liveY = priceToY(livePrice);
            return (
              <g>
                <line
                  x1={padLeft}
                  y1={liveY}
                  x2={width - padRight}
                  y2={liveY}
                  stroke="#10b981"
                  strokeDasharray="2 2"
                  strokeWidth={1}
                />
                <rect
                  x={width - padRight + 2}
                  y={liveY - 9}
                  width={68}
                  height={18}
                  rx={4}
                  fill="#059669"
                />
                <text
                  x={width - padRight + 6}
                  y={liveY + 3.5}
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {livePrice >= 1000
                    ? livePrice.toFixed(0)
                    : livePrice >= 10
                      ? livePrice.toFixed(2)
                      : livePrice.toFixed(4)}
                </text>
              </g>
            );
          })()}

          {/* RSI Sub-pane */}
          {showRsi && (
            <g transform={`translate(0, ${priceHeight + 10})`}>
              <line
                x1={padLeft}
                y1={0}
                x2={width - padRight}
                y2={0}
                stroke="#27272a"
                strokeWidth={1}
              />
              {/* 70 and 30 lines */}
              <line
                x1={padLeft}
                y1={rsiHeight * 0.3}
                x2={width - padRight}
                y2={rsiHeight * 0.3}
                stroke="#f43f5e"
                strokeOpacity={0.3}
                strokeDasharray="3 3"
              />
              <line
                x1={padLeft}
                y1={rsiHeight * 0.7}
                x2={width - padRight}
                y2={rsiHeight * 0.7}
                stroke="#10b981"
                strokeOpacity={0.3}
                strokeDasharray="3 3"
              />
              <text
                x={width - padRight + 6}
                y={rsiHeight * 0.3 + 3}
                fill="#71717a"
                fontSize="9"
                fontFamily="monospace"
              >
                70
              </text>
              <text
                x={width - padRight + 6}
                y={rsiHeight * 0.7 + 3}
                fill="#71717a"
                fontSize="9"
                fontFamily="monospace"
              >
                30
              </text>
              <path
                d={(() => {
                  let d = "";
                  let started = false;
                  rsi14.forEach((val, i) => {
                    if (val === null) return;
                    const x = padLeft + i * stepX + stepX / 2;
                    const y = ((100 - val) / 100) * rsiHeight;
                    if (!started) {
                      d += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
                      started = true;
                    } else {
                      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
                    }
                  });
                  return d;
                })()}
                fill="none"
                stroke="#c084fc"
                strokeWidth={1.4}
              />
            </g>
          )}

          {/* Hover Crosshair */}
          {hoverIdx !== null && activeCandle && (
            <line
              x1={padLeft + hoverIdx * stepX + stepX / 2}
              y1={padTop}
              x2={padLeft + hoverIdx * stepX + stepX / 2}
              y2={priceHeight + rsiHeight}
              stroke="#52525b"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          )}
        </svg>
      </div>
    </div>
  );
}
