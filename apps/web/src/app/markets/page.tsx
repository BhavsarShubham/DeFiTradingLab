"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Star, ArrowUpRight } from "lucide-react";
import { ASSETS, formatPct, formatUsd } from "@/lib/market-data";
import { useTrading } from "@/lib/trading-context";

function Sparkline({ data, positive }: { data: number[]; positive: boolean }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 88;
  const h = 24;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={w} height={h} className="inline-block">
      <polyline
        fill="none"
        stroke={positive ? "#10b981" : "#f43f5e"}
        strokeWidth="1.5"
        points={pts}
      />
    </svg>
  );
}

export default function MarketsPage() {
  const router = useRouter();
  const {
    tickers,
    watchlists,
    toggleWatchlistSymbol,
    createWatchlist,
    setSelectedSymbol,
  } = useTrading();

  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("ALL");
  const [newWatchlistName, setNewWatchlistName] = useState("");

  const activeWatchlist = watchlists.find((w) => w.id === activeFilter);
  const targetWatchlistId = activeWatchlist?.id ?? watchlists[0]?.id;

  const filteredAssets = useMemo(() => {
    return ASSETS.filter((a) => {
      const matchesQuery =
        a.symbol.toLowerCase().includes(query.toLowerCase()) ||
        a.name.toLowerCase().includes(query.toLowerCase());
      if (!matchesQuery) return false;
      if (activeFilter === "ALL") return true;
      if (activeWatchlist) return activeWatchlist.symbols.includes(a.symbol);
      return a.category === activeFilter;
    });
  }, [query, activeFilter, activeWatchlist]);

  const handleCreateWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWatchlistName.trim()) return;
    createWatchlist(newWatchlistName);
    setNewWatchlistName("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-50">
            Markets &amp; Watchlists
          </h1>
          <p className="text-xs text-zinc-400">
            Live simulated crypto &amp; DeFi pairs, 24h metrics, and custom watchlists.
          </p>
        </div>

        <form onSubmit={handleCreateWatchlist} className="flex items-center gap-2">
          <input
            type="text"
            value={newWatchlistName}
            onChange={(e) => setNewWatchlistName(e.target.value)}
            placeholder="New watchlist name..."
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Watchlist
          </button>
        </form>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {["ALL", "Layer 1", "Layer 2", "DeFi", "Oracle"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeFilter === cat
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {cat}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-zinc-800" />
          {watchlists.map((wl) => (
            <button
              key={wl.id}
              type="button"
              onClick={() => setActiveFilter(wl.id)}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeFilter === wl.id
                  ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40"
                  : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Star className="h-3 w-3" />
              {wl.name} ({wl.symbols.length})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol or name..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 pl-8 pr-3 text-xs text-zinc-100 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Markets Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-900/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800/80 text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-3">Watch</th>
                <th className="px-4 py-3">Asset</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">24h Change</th>
                <th className="px-4 py-3 text-right">24h High / Low</th>
                <th className="px-4 py-3 text-right">24h Volume</th>
                <th className="px-4 py-3 text-center">24h Trend</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-zinc-500"
                  >
                    No assets match your current filter.
                  </td>
                </tr>
              ) : (
                filteredAssets.map((a) => {
                  const t = tickers[a.symbol];
                  const chg = t?.change24hPct ?? 0;
                  const starred = targetWatchlistId
                    ? watchlists
                        .find((w) => w.id === targetWatchlistId)
                        ?.symbols.includes(a.symbol)
                    : false;

                  return (
                    <tr key={a.symbol} className="hover:bg-zinc-800/30">
                      <td className="px-4 py-3">
                        {targetWatchlistId && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleWatchlistSymbol(targetWatchlistId, a.symbol)
                            }
                            className="text-zinc-500 hover:text-amber-400"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                starred ? "fill-amber-400 text-amber-400" : ""
                              }`}
                            />
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-zinc-100">
                          {a.symbol}/USD
                        </div>
                        <div className="text-[11px] text-zinc-500">{a.name}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                          {a.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-zinc-100">
                        {formatUsd(t?.price ?? a.basePrice)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-medium tabular-nums ${
                          chg >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {formatPct(chg)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11px] tabular-nums text-zinc-400">
                        {formatUsd(t?.high24h ?? a.basePrice)} /{" "}
                        {formatUsd(t?.low24h ?? a.basePrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-300">
                        {formatUsd(t?.volume24h ?? 0, true)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Sparkline
                          data={t?.sparkline ?? []}
                          positive={chg >= 0}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSymbol(a.symbol);
                            router.push("/");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/25"
                        >
                          Trade <ArrowUpRight className="h-3 w-3" />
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
    </div>
  );
}
