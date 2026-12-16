"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
<<<<<<< HEAD
  useRef,
=======
>>>>>>> 717ea8488ee2de4593f0a0e163dbaa986a1b3246
  useState,
} from "react";
import {
  ASSETS,
  buildInitialTickers,
  getAssetBySymbol,
} from "./market-data";
import type {
  MarketTicker,
  OrderSide,
  PaperOrder,
  PaperTrade,
  Portfolio,
  Timeframe,
  Watchlist,
} from "./types";

const STORAGE_KEY = "defi_trading_lab_state_v1";
const FEE_RATE = 0.001; // 0.10% simulated taker fee

interface PersistedState {
  portfolios: Portfolio[];
  activePortfolioId: string;
  watchlists: Watchlist[];
}

interface PlaceOrderInput {
  side: OrderSide;
  symbol: string;
  quantity: number;
}

interface PlaceOrderResult {
  ok: boolean;
  error?: string;
  trade?: PaperTrade;
}

interface TradingContextValue {
  portfolios: Portfolio[];
  activePortfolio: Portfolio;
  activePortfolioId: string;
  selectPortfolio: (id: string) => void;
  createPortfolio: (name: string, initialBalance: number) => void;
  resetPortfolio: (id: string) => void;
  watchlists: Watchlist[];
  toggleWatchlistSymbol: (watchlistId: string, symbol: string) => void;
  createWatchlist: (name: string) => void;
  isInAnyWatchlist: (symbol: string) => boolean;
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  timeframe: Timeframe;
  setTimeframe: (tf: Timeframe) => void;
  tickers: Record<string, MarketTicker>;
  placeOrder: (input: PlaceOrderInput) => PlaceOrderResult;
  portfolioEquity: number;
  portfolioUnrealizedPnl: number;
  portfolioRealizedPnl: number;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

function createDefaultState(): PersistedState {
  const now = Date.now();
  const btcExec = 92400;
  const btcQty = 0.035;
  const btcTotal = btcExec * btcQty;
  const btcFee = btcTotal * FEE_RATE;

  const ethExec = 3310;
  const ethQty = 0.65;
  const ethTotal = ethExec * ethQty;
  const ethFee = ethTotal * FEE_RATE;

  const initialCash = 10000 - (btcTotal + btcFee) - (ethTotal + ethFee);

  const mainPortfolio: Portfolio = {
    id: "portfolio-main",
    name: "Main Paper Fund",
    initialBalance: 10000,
    cashBalance: Number(initialCash.toFixed(2)),
    balances: [
      {
        assetSymbol: "BTC",
        quantity: btcQty,
        avgCostBasis: btcExec,
        updatedAt: new Date(now - 3600_000 * 6).toISOString(),
      },
      {
        assetSymbol: "ETH",
        quantity: ethQty,
        avgCostBasis: ethExec,
        updatedAt: new Date(now - 3600_000 * 3).toISOString(),
      },
    ],
    orders: [
      {
        id: "ord-seed-1",
        portfolioId: "portfolio-main",
        assetSymbol: "BTC",
        side: "BUY",
        orderType: "MARKET",
        quantity: btcQty,
        requestedPrice: btcExec,
        status: "FILLED",
        idempotencyKey: "seed-btc-001",
        createdAt: new Date(now - 3600_000 * 6).toISOString(),
      },
      {
        id: "ord-seed-2",
        portfolioId: "portfolio-main",
        assetSymbol: "ETH",
        side: "BUY",
        orderType: "MARKET",
        quantity: ethQty,
        requestedPrice: ethExec,
        status: "FILLED",
        idempotencyKey: "seed-eth-001",
        createdAt: new Date(now - 3600_000 * 3).toISOString(),
      },
    ],
    trades: [
      {
        id: "trd-seed-1",
        portfolioId: "portfolio-main",
        orderId: "ord-seed-1",
        assetSymbol: "BTC",
        side: "BUY",
        quantity: btcQty,
        executionPrice: btcExec,
        fee: Number(btcFee.toFixed(4)),
        totalValue: Number(btcTotal.toFixed(2)),
        realizedPnl: null,
        executedAt: new Date(now - 3600_000 * 6).toISOString(),
      },
      {
        id: "trd-seed-2",
        portfolioId: "portfolio-main",
        orderId: "ord-seed-2",
        assetSymbol: "ETH",
        side: "BUY",
        quantity: ethQty,
        executionPrice: ethExec,
        fee: Number(ethFee.toFixed(4)),
        totalValue: Number(ethTotal.toFixed(2)),
        realizedPnl: null,
        executedAt: new Date(now - 3600_000 * 3).toISOString(),
      },
    ],
    createdAt: new Date(now - 3600_000 * 24).toISOString(),
  };

  return {
    portfolios: [mainPortfolio],
    activePortfolioId: mainPortfolio.id,
    watchlists: [
      {
        id: "wl-core",
        name: "Core Majors",
        symbols: ["BTC", "ETH", "SOL"],
      },
      {
        id: "wl-defi",
        name: "DeFi & L2",
        symbols: ["ARB", "AAVE", "UNI", "LINK"],
      },
    ],
  };
}

const TradingContext = createContext<TradingContextValue | null>(null);

export function TradingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createDefaultState());
<<<<<<< HEAD
  const stateRef = useRef(state);
  stateRef.current = state;
=======
>>>>>>> 717ea8488ee2de4593f0a0e163dbaa986a1b3246
  const [hydrated, setHydrated] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState<string>("BTC");
  const [timeframe, setTimeframe] = useState<Timeframe>("1h");
  const [tickers, setTickers] = useState<Record<string, MarketTicker>>(() =>
    buildInitialTickers(),
  );

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed.portfolios?.length > 0) {
          setState(parsed);
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  // Simulated live price ticks every 2.5s
  useEffect(() => {
    const timer = setInterval(() => {
      setTickers((prev) => {
        const next: Record<string, MarketTicker> = {};
        for (const asset of ASSETS) {
          const current = prev[asset.symbol];
          if (!current) continue;
          const shock = (Math.random() - 0.498) * asset.volatility * 0.28;
          const newPrice = Math.max(0.0001, current.price * (1 + shock));
          const high24h = Math.max(current.high24h, newPrice);
          const low24h = Math.min(current.low24h, newPrice);
          const spark = [...current.sparkline.slice(1), newPrice];
          const first = spark[0] ?? newPrice;
          const change24hPct = ((newPrice - first) / first) * 100;

          next[asset.symbol] = {
            ...current,
            price: newPrice,
            high24h,
            low24h,
            change24hPct,
            sparkline: spark,
          };
        }
        return next;
      });
    }, 2500);

    return () => clearInterval(timer);
  }, []);

  const activePortfolio = useMemo(() => {
    return (
      state.portfolios.find((p) => p.id === state.activePortfolioId) ??
      state.portfolios[0]
    );
  }, [state.portfolios, state.activePortfolioId]);

  const selectPortfolio = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activePortfolioId: id }));
  }, []);

  const createPortfolio = useCallback((name: string, initialBalance: number) => {
    const trimmed = name.trim() || "New Paper Fund";
    const safeBalance = Math.max(100, initialBalance || 10000);
    const newPortfolio: Portfolio = {
      id: makeId("portfolio"),
      name: trimmed,
      initialBalance: safeBalance,
      cashBalance: safeBalance,
      balances: [],
      orders: [],
      trades: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      portfolios: [...prev.portfolios, newPortfolio],
      activePortfolioId: newPortfolio.id,
    }));
  }, []);

  const resetPortfolio = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      portfolios: prev.portfolios.map((p) =>
        p.id === id
          ? {
              ...p,
              cashBalance: p.initialBalance,
              balances: [],
              orders: [],
              trades: [],
            }
          : p,
      ),
    }));
  }, []);

  const toggleWatchlistSymbol = useCallback(
    (watchlistId: string, symbol: string) => {
      setState((prev) => ({
        ...prev,
        watchlists: prev.watchlists.map((wl) => {
          if (wl.id !== watchlistId) return wl;
          const exists = wl.symbols.includes(symbol);
          return {
            ...wl,
            symbols: exists
              ? wl.symbols.filter((s) => s !== symbol)
              : [...wl.symbols, symbol],
          };
        }),
      }));
    },
    [],
  );

  const createWatchlist = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      watchlists: [
        ...prev.watchlists,
        { id: makeId("wl"), name: trimmed, symbols: [] },
      ],
    }));
  }, []);

  const isInAnyWatchlist = useCallback(
    (symbol: string) => state.watchlists.some((wl) => wl.symbols.includes(symbol)),
    [state.watchlists],
  );

  const placeOrder = useCallback(
    ({ side, symbol, quantity }: PlaceOrderInput): PlaceOrderResult => {
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return { ok: false, error: "Quantity must be greater than 0." };
      }

      const asset = getAssetBySymbol(symbol);
      const livePrice = tickers[asset.symbol]?.price ?? asset.basePrice;
      const totalValue = quantity * livePrice;
      const fee = totalValue * FEE_RATE;
      const nowIso = new Date().toISOString();

<<<<<<< HEAD
      const current = stateRef.current;
      const portfolio =
        current.portfolios.find((p) => p.id === current.activePortfolioId) ??
        current.portfolios[0];

      if (!portfolio) {
        return { ok: false, error: "No active portfolio found." };
      }

      const existingPos = portfolio.balances.find(
        (b) => b.assetSymbol === asset.symbol,
      );

      let nextCashBalance: number;
      let updatedBalances: Portfolio["balances"];
      let realizedPnl: number | null = null;

      if (side === "BUY") {
        const totalRequired = totalValue + fee;
        if (portfolio.cashBalance < totalRequired) {
          return {
            ok: false,
            error: `Insufficient cash balance. Need $${totalRequired.toFixed(2)}.`,
          };
        }

        const prevQty = existingPos?.quantity ?? 0;
        const prevAvg = existingPos?.avgCostBasis ?? 0;
        const newQty = prevQty + quantity;
        const newAvg = (prevQty * prevAvg + quantity * livePrice) / newQty;

        nextCashBalance = portfolio.cashBalance - totalRequired;
        updatedBalances = existingPos
          ? portfolio.balances.map((b) =>
              b.assetSymbol === asset.symbol
                ? {
                    ...b,
                    quantity: newQty,
                    avgCostBasis: newAvg,
                    updatedAt: nowIso,
                  }
                : b,
            )
          : [
              ...portfolio.balances,
              {
                assetSymbol: asset.symbol,
                quantity: newQty,
                avgCostBasis: newAvg,
                updatedAt: nowIso,
              },
            ];
      } else {
        const heldQty = existingPos?.quantity ?? 0;
        if (heldQty < quantity - 1e-12) {
          return {
            ok: false,
            error: `Insufficient ${asset.symbol} position. Held: ${heldQty.toFixed(6)}.`,
          };
        }

        const avgCost = existingPos?.avgCostBasis ?? livePrice;
        realizedPnl = (livePrice - avgCost) * quantity - fee;
        const netProceeds = totalValue - fee;
        const remainingQty = heldQty - quantity;

        nextCashBalance = portfolio.cashBalance + netProceeds;
        updatedBalances =
          remainingQty <= 1e-10
            ? portfolio.balances.filter((b) => b.assetSymbol !== asset.symbol)
            : portfolio.balances.map((b) =>
                b.assetSymbol === asset.symbol
                  ? { ...b, quantity: remainingQty, updatedAt: nowIso }
                  : b,
              );
      }

      const orderId = makeId("ord");
      const order: PaperOrder = {
        id: orderId,
        portfolioId: portfolio.id,
        assetSymbol: asset.symbol,
        side,
        orderType: "MARKET",
        quantity,
        requestedPrice: livePrice,
        status: "FILLED",
        idempotencyKey: makeId("idem"),
        createdAt: nowIso,
      };

      const trade: PaperTrade = {
        id: makeId("trd"),
        portfolioId: portfolio.id,
        orderId,
        assetSymbol: asset.symbol,
        side,
        quantity,
        executionPrice: livePrice,
        fee,
        totalValue,
        realizedPnl,
        executedAt: nowIso,
      };

      const nextState: PersistedState = {
        ...current,
        portfolios: current.portfolios.map((p) =>
          p.id === portfolio.id
            ? {
                ...p,
                cashBalance: nextCashBalance,
                balances: updatedBalances,
                orders: [order, ...p.orders],
                trades: [trade, ...p.trades],
              }
            : p,
        ),
      };

      stateRef.current = nextState;
      setState(nextState);

      return { ok: true, trade };
=======
      let result: PlaceOrderResult = { ok: false, error: "Order failed." };

      setState((prev) => {
        const portfolio =
          prev.portfolios.find((p) => p.id === prev.activePortfolioId) ??
          prev.portfolios[0];

        const existingPos = portfolio.balances.find(
          (b) => b.assetSymbol === asset.symbol,
        );

        if (side === "BUY") {
          const totalRequired = totalValue + fee;
          if (portfolio.cashBalance < totalRequired) {
            result = {
              ok: false,
              error: `Insufficient cash balance. Need $${totalRequired.toFixed(2)}.`,
            };
            return prev;
          }

          const orderId = makeId("ord");
          const order: PaperOrder = {
            id: orderId,
            portfolioId: portfolio.id,
            assetSymbol: asset.symbol,
            side,
            orderType: "MARKET",
            quantity,
            requestedPrice: livePrice,
            status: "FILLED",
            idempotencyKey: makeId("idem"),
            createdAt: nowIso,
          };

          const trade: PaperTrade = {
            id: makeId("trd"),
            portfolioId: portfolio.id,
            orderId,
            assetSymbol: asset.symbol,
            side,
            quantity,
            executionPrice: livePrice,
            fee,
            totalValue,
            realizedPnl: null,
            executedAt: nowIso,
          };

          const prevQty = existingPos?.quantity ?? 0;
          const prevAvg = existingPos?.avgCostBasis ?? 0;
          const newQty = prevQty + quantity;
          const newAvg =
            (prevQty * prevAvg + quantity * livePrice) / newQty;

          const updatedBalances = existingPos
            ? portfolio.balances.map((b) =>
                b.assetSymbol === asset.symbol
                  ? {
                      ...b,
                      quantity: newQty,
                      avgCostBasis: newAvg,
                      updatedAt: nowIso,
                    }
                  : b,
              )
            : [
                ...portfolio.balances,
                {
                  assetSymbol: asset.symbol,
                  quantity: newQty,
                  avgCostBasis: newAvg,
                  updatedAt: nowIso,
                },
              ];

          result = { ok: true, trade };

          return {
            ...prev,
            portfolios: prev.portfolios.map((p) =>
              p.id === portfolio.id
                ? {
                    ...p,
                    cashBalance: portfolio.cashBalance - totalRequired,
                    balances: updatedBalances,
                    orders: [order, ...p.orders],
                    trades: [trade, ...p.trades],
                  }
                : p,
            ),
          };
        } else {
          const heldQty = existingPos?.quantity ?? 0;
          if (heldQty < quantity - 1e-12) {
            result = {
              ok: false,
              error: `Insufficient ${asset.symbol} position. Held: ${heldQty.toFixed(6)}.`,
            };
            return prev;
          }

          const avgCost = existingPos?.avgCostBasis ?? livePrice;
          const realizedPnl = (livePrice - avgCost) * quantity - fee;
          const netProceeds = totalValue - fee;

          const orderId = makeId("ord");
          const order: PaperOrder = {
            id: orderId,
            portfolioId: portfolio.id,
            assetSymbol: asset.symbol,
            side,
            orderType: "MARKET",
            quantity,
            requestedPrice: livePrice,
            status: "FILLED",
            idempotencyKey: makeId("idem"),
            createdAt: nowIso,
          };

          const trade: PaperTrade = {
            id: makeId("trd"),
            portfolioId: portfolio.id,
            orderId,
            assetSymbol: asset.symbol,
            side,
            quantity,
            executionPrice: livePrice,
            fee,
            totalValue,
            realizedPnl,
            executedAt: nowIso,
          };

          const remainingQty = heldQty - quantity;
          const updatedBalances =
            remainingQty <= 1e-10
              ? portfolio.balances.filter((b) => b.assetSymbol !== asset.symbol)
              : portfolio.balances.map((b) =>
                  b.assetSymbol === asset.symbol
                    ? { ...b, quantity: remainingQty, updatedAt: nowIso }
                    : b,
                );

          result = { ok: true, trade };

          return {
            ...prev,
            portfolios: prev.portfolios.map((p) =>
              p.id === portfolio.id
                ? {
                    ...p,
                    cashBalance: portfolio.cashBalance + netProceeds,
                    balances: updatedBalances,
                    orders: [order, ...p.orders],
                    trades: [trade, ...p.trades],
                  }
                : p,
            ),
          };
        }
      });

      return result;
>>>>>>> 717ea8488ee2de4593f0a0e163dbaa986a1b3246
    },
    [tickers],
  );

  const { portfolioEquity, portfolioUnrealizedPnl, portfolioRealizedPnl } =
    useMemo(() => {
      let holdingsValue = 0;
      let unrealized = 0;
      for (const b of activePortfolio.balances) {
        const mark = tickers[b.assetSymbol]?.price ?? b.avgCostBasis;
        holdingsValue += b.quantity * mark;
        unrealized += (mark - b.avgCostBasis) * b.quantity;
      }
      const realized = activePortfolio.trades.reduce(
        (sum, t) => sum + (t.realizedPnl ?? 0),
        0,
      );
      return {
        portfolioEquity: activePortfolio.cashBalance + holdingsValue,
        portfolioUnrealizedPnl: unrealized,
        portfolioRealizedPnl: realized,
      };
    }, [activePortfolio, tickers]);

  const value: TradingContextValue = {
    portfolios: state.portfolios,
    activePortfolio,
    activePortfolioId: activePortfolio.id,
    selectPortfolio,
    createPortfolio,
    resetPortfolio,
    watchlists: state.watchlists,
    toggleWatchlistSymbol,
    createWatchlist,
    isInAnyWatchlist,
    selectedSymbol,
    setSelectedSymbol,
    timeframe,
    setTimeframe,
    tickers,
    placeOrder,
    portfolioEquity,
    portfolioUnrealizedPnl,
    portfolioRealizedPnl,
  };

  return (
    <TradingContext.Provider value={value}>{children}</TradingContext.Provider>
  );
}

export function useTrading(): TradingContextValue {
  const ctx = useContext(TradingContext);
  if (!ctx) {
    throw new Error("useTrading must be used within a TradingProvider");
  }
  return ctx;
}
