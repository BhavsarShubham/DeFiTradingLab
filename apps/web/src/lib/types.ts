export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET";
export type OrderStatus = "PENDING" | "FILLED" | "REJECTED";
export type Timeframe = "1m" | "5m" | "15m" | "1h" | "4h" | "1d";

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  category: "Layer 1" | "Layer 2" | "DeFi" | "Oracle";
  basePrice: number;
  volatility: number;
  isActive: boolean;
}

export interface MarketCandle {
  timestamp: number; // unix ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketTicker {
  symbol: string;
  price: number;
  change24hPct: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  sparkline: number[];
}

export interface PortfolioBalance {
  assetSymbol: string;
  quantity: number;
  avgCostBasis: number;
  updatedAt: string;
}

export interface PaperOrder {
  id: string;
  portfolioId: string;
  assetSymbol: string;
  side: OrderSide;
  orderType: OrderType;
  quantity: number;
  requestedPrice: number;
  status: OrderStatus;
  idempotencyKey: string;
  createdAt: string;
}

export interface PaperTrade {
  id: string;
  portfolioId: string;
  orderId: string;
  assetSymbol: string;
  side: OrderSide;
  quantity: number;
  executionPrice: number;
  fee: number;
  totalValue: number;
  realizedPnl: number | null;
  executedAt: string;
}

export interface Portfolio {
  id: string;
  name: string;
  initialBalance: number;
  cashBalance: number;
  balances: PortfolioBalance[];
  orders: PaperOrder[];
  trades: PaperTrade[];
  createdAt: string;
}

export interface Watchlist {
  id: string;
  name: string;
  symbols: string[];
}

export interface QuantMetrics {
  annualizedVolatilityPct: number;
  sharpeRatio: number;
  maxDrawdownPct: number;
  rsi14: number;
  macd: number;
  macdSignal: number;
  sma20: number;
  ema50: number;
  bollingerWidthPct: number;
  trendSignal: "BULLISH" | "BEARISH" | "NEUTRAL";
}

export interface BacktestTrade {
  timestamp: number;
  side: OrderSide;
  price: number;
  equityAfter: number;
}

export interface BacktestResult {
  strategyName: string;
  initialCapital: number;
  finalEquity: number;
  totalReturnPct: number;
  maxDrawdownPct: number;
  winRatePct: number;
  tradeCount: number;
  equityCurve: { timestamp: number; equity: number }[];
  signals: BacktestTrade[];
}
