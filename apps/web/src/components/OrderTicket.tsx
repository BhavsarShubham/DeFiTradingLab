"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, AlertCircle } from "lucide-react";
import { formatQty, formatUsd, getAssetBySymbol } from "@/lib/market-data";
import { useTrading } from "@/lib/trading-context";
import type { OrderSide } from "@/lib/types";

const FEE_RATE = 0.001;

export function OrderTicket() {
  const { selectedSymbol, tickers, activePortfolio, placeOrder } = useTrading();
  const [side, setSide] = useState<OrderSide>("BUY");
  const [qtyInput, setQtyInput] = useState<string>("0.05");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const asset = getAssetBySymbol(selectedSymbol);
  const price = tickers[selectedSymbol]?.price ?? asset.basePrice;

  const heldBalance = useMemo(() => {
    return (
      activePortfolio.balances.find((b) => b.assetSymbol === selectedSymbol)
        ?.quantity ?? 0
    );
  }, [activePortfolio.balances, selectedSymbol]);

  const parsedQty = Number(qtyInput);
  const validQty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0;
  const notional = validQty * price;
  const estimatedFee = notional * FEE_RATE;
  const estimatedTotal = side === "BUY" ? notional + estimatedFee : notional - estimatedFee;

  const handlePercentClick = (pct: number) => {
    setFeedback(null);
    if (side === "BUY") {
      const maxSpendable = activePortfolio.cashBalance / (1 + FEE_RATE);
      const qty = (maxSpendable * pct) / price;
      setQtyInput(qty > 0 ? qty.toFixed(6) : "0");
    } else {
      const qty = heldBalance * pct;
      setQtyInput(qty > 0 ? qty.toFixed(6) : "0");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = placeOrder({
      side,
      symbol: selectedSymbol,
      quantity: parsedQty,
    });
    if (res.ok && res.trade) {
      setFeedback({
        type: "success",
        message: `${res.trade.side} ${formatQty(res.trade.quantity)} ${res.trade.assetSymbol} filled @ ${formatUsd(res.trade.executionPrice)}`,
      });
    } else {
      setFeedback({
        type: "error",
        message: res.error ?? "Unable to place paper order.",
      });
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">
          Paper Order Ticket
        </h2>
        <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
          MARKET
        </span>
      </div>

      {/* Buy / Sell Tabs */}
      <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-lg bg-zinc-950 p-1">
        <button
          type="button"
          onClick={() => {
            setSide("BUY");
            setFeedback(null);
          }}
          className={`flex items-center justify-center gap-1 rounded-md py-2 text-xs font-semibold transition ${
            side === "BUY"
              ? "bg-emerald-500 text-zinc-950 shadow"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
          Buy {selectedSymbol}
        </button>
        <button
          type="button"
          onClick={() => {
            setSide("SELL");
            setFeedback(null);
          }}
          className={`flex items-center justify-center gap-1 rounded-md py-2 text-xs font-semibold transition ${
            side === "SELL"
              ? "bg-rose-500 text-white shadow"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <ArrowDownRight className="h-3.5 w-3.5" />
          Sell {selectedSymbol}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>
            {side === "BUY" ? "Available Cash" : `Available ${selectedSymbol}`}
          </span>
          <span className="font-mono font-medium tabular-nums text-zinc-200">
            {side === "BUY"
              ? formatUsd(activePortfolio.cashBalance)
              : `${formatQty(heldBalance)} ${selectedSymbol}`}
          </span>
        </div>

        <div>
          <label
            htmlFor="order-qty"
            className="mb-1 block text-xs font-medium text-zinc-400"
          >
            Quantity ({selectedSymbol})
          </label>
          <div className="relative">
            <input
              id="order-qty"
              type="number"
              step="any"
              min="0"
              value={qtyInput}
              onChange={(e) => {
                setQtyInput(e.target.value);
                setFeedback(null);
              }}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 pr-14 font-mono text-sm tabular-nums text-zinc-100 outline-none transition focus:border-emerald-500"
              placeholder="0.00"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-500">
              {selectedSymbol}
            </span>
          </div>
        </div>

        {/* Quick-fill percentages */}
        <div className="grid grid-cols-4 gap-1.5">
          {[0.25, 0.5, 0.75, 1].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => handlePercentClick(pct)}
              className="rounded-md border border-zinc-800 bg-zinc-950 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
            >
              {pct * 100}%
            </button>
          ))}
        </div>

        {/* Summary */}
        <div className="space-y-1.5 rounded-lg border border-zinc-800/70 bg-zinc-950/60 p-3 text-xs">
          <div className="flex justify-between text-zinc-400">
            <span>Est. Execution Price</span>
            <span className="font-mono tabular-nums text-zinc-200">
              {formatUsd(price)}
            </span>
          </div>
          <div className="flex justify-between text-zinc-400">
            <span>Order Value</span>
            <span className="font-mono tabular-nums text-zinc-200">
              {formatUsd(notional)}
            </span>
          </div>
          <div className="flex justify-between text-zinc-400">
            <span>Simulated Fee (0.10%)</span>
            <span className="font-mono tabular-nums text-zinc-300">
              {formatUsd(estimatedFee)}
            </span>
          </div>
          <div className="border-t border-zinc-800 pt-1.5 flex justify-between font-medium text-zinc-100">
            <span>{side === "BUY" ? "Total Cost" : "Net Proceeds"}</span>
            <span className="font-mono tabular-nums">
              {formatUsd(Math.max(0, estimatedTotal))}
            </span>
          </div>
        </div>

        <button
          type="submit"
          className={`w-full rounded-lg py-2.5 text-xs font-semibold uppercase tracking-wide transition ${
            side === "BUY"
              ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
              : "bg-rose-500 text-white hover:bg-rose-400"
          }`}
        >
          Place Paper {side} Order
        </button>

        {feedback && (
          <div
            className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
              feedback.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-300"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </form>
    </div>
  );
}
