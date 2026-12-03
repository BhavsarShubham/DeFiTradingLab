import type {
  Asset,
  BacktestResult,
  BacktestTrade,
  MarketCandle,
  MarketTicker,
  QuantMetrics,
  Timeframe,
} from "./types";

export const ASSETS: Asset[] = [
  {
    id: "asset-btc",
    symbol: "BTC",
    name: "Bitcoin",
    category: "Layer 1",
    basePrice: 94250,
    volatility: 0.012,
    isActive: true,
  },
  {
    id: "asset-eth",
    symbol: "ETH",
    name: "Ethereum",
    category: "Layer 1",
    basePrice: 3420,
    volatility: 0.016,
    isActive: true,
  },
  {
    id: "asset-sol",
    symbol: "SOL",
    name: "Solana",
    category: "Layer 1",
    basePrice: 218.5,
    volatility: 0.024,
    isActive: true,
  },
  {
    id: "asset-arb",
    symbol: "ARB",
    name: "Arbitrum",
    category: "Layer 2",
    basePrice: 1.18,
    volatility: 0.028,
    isActive: true,
  },
  {
    id: "asset-link",
    symbol: "LINK",
    name: "Chainlink",
    category: "Oracle",
    basePrice: 22.4,
    volatility: 0.022,
    isActive: true,
  },
  {
    id: "asset-avax",
    symbol: "AVAX",
    name: "Avalanche",
    category: "Layer 1",
    basePrice: 44.8,
    volatility: 0.025,
    isActive: true,
  },
  {
    id: "asset-aave",
    symbol: "AAVE",
    name: "Aave",
    category: "DeFi",
    basePrice: 268.0,
    volatility: 0.023,
    isActive: true,
  },
  {
    id: "asset-uni",
    symbol: "UNI",
    name: "Uniswap",
    category: "DeFi",
    basePrice: 14.65,
    volatility: 0.026,
    isActive: true,
  },
];

export const TIMEFRAME_MS: Record<Timeframe, number> = {
  "1m": 60_000,
  "5m": 5 * 60_000,
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
  "4h": 4 * 60 * 60_000,
  "1d": 24 * 60 * 60_000,
};

function createSeededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getAssetBySymbol(symbol: string): Asset {
  return ASSETS.find((a) => a.symbol === symbol) ?? ASSETS[0];
}

export function generateCandles(
  symbol: string,
  timeframe: Timeframe,
  count = 120,
  endTime = Date.now(),
): MarketCandle[] {
  const asset = getAssetBySymbol(symbol);
  const stepMs = TIMEFRAME_MS[timeframe];
  const alignedEnd = Math.floor(endTime / stepMs) * stepMs;
  const rng = createSeededRng(`${symbol}-${timeframe}`);

  const timeframeScale = Math.sqrt(stepMs / TIMEFRAME_MS["1h"]);
  const vol = asset.volatility * timeframeScale;

  // Walk backwards in log-returns then normalize so the latest close is near basePrice
  const returns: number[] = [];
  let drift = 0;
  for (let i = 0; i < count; i++) {
    const wave = Math.sin(i / 14) * 0.15 + Math.cos(i / 29) * 0.1;
    const shock = (rng() - 0.495) * 2;
    drift = drift * 0.65 + shock * 0.35;
    returns.push((drift + wave * 0.25) * vol);
  }

  let price = asset.basePrice * 0.92;
  const candles: MarketCandle[] = [];

  for (let i = 0; i < count; i++) {
    const ts = alignedEnd - (count - 1 - i) * stepMs;
    const open = price;
    const ret = returns[i];
    const close = Math.max(open * (1 + ret), asset.basePrice * 0.2);

    const wickUp = rng() * vol * open * 0.85;
    const wickDown = rng() * vol * open * 0.85;
    const high = Math.max(open, close) + wickUp;
    const low = Math.max(0.0001, Math.min(open, close) - wickDown);

    const baseVol = (50_000_000 / asset.basePrice) * (stepMs / TIMEFRAME_MS["1h"]);
    const volume = baseVol * (0.4 + rng() * 1.4) * (1 + Math.abs(ret) * 18);

    candles.push({
      timestamp: ts,
      open,
      high,
      low,
      close,
      volume,
    });

    price = close;
  }

  // Scale series so final close matches asset.basePrice smoothly
  const lastClose = candles[candles.length - 1]?.close ?? asset.basePrice;
  const scale = asset.basePrice / lastClose;

  return candles.map((c) => ({
    ...c,
    open: c.open * scale,
    high: c.high * scale,
    low: c.low * scale,
    close: c.close * scale,
  }));
}

export function buildInitialTickers(): Record<string, MarketTicker> {
  const map: Record<string, MarketTicker> = {};
  for (const asset of ASSETS) {
    const candles = generateCandles(asset.symbol, "1h", 24);
    const first = candles[0];
    const last = candles[candles.length - 1];
    const high24h = Math.max(...candles.map((c) => c.high));
    const low24h = Math.min(...candles.map((c) => c.low));
    const volume24h = candles.reduce((sum, c) => sum + c.volume * c.close, 0);
    const change24hPct = ((last.close - first.open) / first.open) * 100;

    map[asset.symbol] = {
      symbol: asset.symbol,
      price: last.close,
      change24hPct,
      high24h,
      low24h,
      volume24h,
      sparkline: candles.map((c) => c.close),
    };
  }
  return map;
}

export function calculateSMA(values: number[], period: number): (number | null)[] {
  return values.map((_, idx) => {
    if (idx + 1 < period) return null;
    let sum = 0;
    for (let j = idx - period + 1; j <= idx; j++) {
      sum += values[j];
    }
    return sum / period;
  });
}

export function calculateEMA(values: number[], period: number): (number | null)[] {
  const k = 2 / (period + 1);
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period) return result;

  let ema = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result[period - 1] = ema;

  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    result[i] = ema;
  }
  return result;
}

export function calculateBollingerBands(
  values: number[],
  period = 20,
  stdMult = 2,
): { upper: (number | null)[]; middle: (number | null)[]; lower: (number | null)[] } {
  const middle = calculateSMA(values, period);
  const upper: (number | null)[] = [];
  const lower: (number | null)[] = [];

  for (let i = 0; i < values.length; i++) {
    const mid = middle[i];
    if (mid === null) {
      upper.push(null);
      lower.push(null);
      continue;
    }
    let sqSum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = values[j] - mid;
      sqSum += diff * diff;
    }
    const std = Math.sqrt(sqSum / period);
    upper.push(mid + std * stdMult);
    lower.push(mid - std * stdMult);
  }

  return { upper, middle, lower };
}

export function calculateRSI(values: number[], period = 14): (number | null)[] {
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= period) return result;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    if (change >= 0) avgGain += change;
    else avgLoss += Math.abs(change);
  }
  avgGain /= period;
  avgLoss /= period;

  result[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    result[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }

  return result;
}

export function calculateQuantMetrics(
  candles: MarketCandle[],
  timeframe: Timeframe,
): QuantMetrics {
  const closes = candles.map((c) => c.close);
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }

  const meanRet = returns.reduce((a, b) => a + b, 0) / Math.max(1, returns.length);
  const variance =
    returns.reduce((a, r) => a + (r - meanRet) ** 2, 0) / Math.max(1, returns.length - 1);
  const stdDev = Math.sqrt(variance);

  const periodsPerYear = (365 * 24 * 60 * 60_000) / TIMEFRAME_MS[timeframe];
  const annualizedVolatilityPct = stdDev * Math.sqrt(periodsPerYear) * 100;
  const sharpeRatio = stdDev === 0 ? 0 : (meanRet / stdDev) * Math.sqrt(periodsPerYear);

  let peak = closes[0] ?? 1;
  let maxDrawdownPct = 0;
  for (const c of closes) {
    if (c > peak) peak = c;
    const dd = ((peak - c) / peak) * 100;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;
  }

  const rsiArr = calculateRSI(closes, 14);
  const sma20Arr = calculateSMA(closes, 20);
  const ema50Arr = calculateEMA(closes, 50);
  const ema12Arr = calculateEMA(closes, 12);
  const ema26Arr = calculateEMA(closes, 26);
  const bb = calculateBollingerBands(closes, 20, 2);

  const lastIdx = closes.length - 1;
  const rsi14 = rsiArr[lastIdx] ?? 50;
  const sma20 = sma20Arr[lastIdx] ?? closes[lastIdx] ?? 0;
  const ema50 = ema50Arr[lastIdx] ?? closes[lastIdx] ?? 0;

  const macdSeries: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (ema12Arr[i] !== null && ema26Arr[i] !== null) {
      macdSeries.push((ema12Arr[i] as number) - (ema26Arr[i] as number));
    }
  }
  const macdSignalArr = calculateEMA(macdSeries, 9);
  const macd = macdSeries[macdSeries.length - 1] ?? 0;
  const macdSignal = macdSignalArr[macdSignalArr.length - 1] ?? 0;

  const bbUpper = bb.upper[lastIdx] ?? sma20;
  const bbLower = bb.lower[lastIdx] ?? sma20;
  const bollingerWidthPct = sma20 > 0 ? ((bbUpper - bbLower) / sma20) * 100 : 0;

  let trendSignal: QuantMetrics["trendSignal"] = "NEUTRAL";
  if (sma20 > ema50 * 1.002 && rsi14 > 50) trendSignal = "BULLISH";
  else if (sma20 < ema50 * 0.998 && rsi14 < 50) trendSignal = "BEARISH";

  return {
    annualizedVolatilityPct,
    sharpeRatio,
    maxDrawdownPct,
    rsi14,
    macd,
    macdSignal,
    sma20,
    ema50,
    bollingerWidthPct,
    trendSignal,
  };
}

export function runStrategyBacktest(
  candles: MarketCandle[],
  strategy: "SMA_CROSSOVER" | "RSI_MEAN_REVERSION",
  initialCapital = 10_000,
): BacktestResult {
  const closes = candles.map((c) => c.close);
  const smaFast = calculateSMA(closes, 9);
  const smaSlow = calculateSMA(closes, 21);
  const rsi = calculateRSI(closes, 14);

  let cash = initialCapital;
  let qty = 0;
  let entryPrice = 0;
  let wins = 0;
  let closedTrades = 0;
  const feeRate = 0.001;

  const equityCurve: { timestamp: number; equity: number }[] = [];
  const signals: BacktestTrade[] = [];

  for (let i = 1; i < candles.length; i++) {
    const price = closes[i];
    let buySignal = false;
    let sellSignal = false;

    if (strategy === "SMA_CROSSOVER") {
      const fPrev = smaFast[i - 1];
      const sPrev = smaSlow[i - 1];
      const fCurr = smaFast[i];
      const sCurr = smaSlow[i];
      if (fPrev !== null && sPrev !== null && fCurr !== null && sCurr !== null) {
        if (fPrev <= sPrev && fCurr > sCurr) buySignal = true;
        if (fPrev >= sPrev && fCurr < sCurr) sellSignal = true;
      }
    } else {
      const rCurr = rsi[i];
      if (rCurr !== null) {
        if (rCurr < 35) buySignal = true;
        if (rCurr > 68) sellSignal = true;
      }
    }

    if (buySignal && qty === 0 && cash > 0) {
      const investable = cash / (1 + feeRate);
      qty = investable / price;
      entryPrice = price;
      cash = 0;
      signals.push({
        timestamp: candles[i].timestamp,
        side: "BUY",
        price,
        equityAfter: qty * price,
      });
    } else if (sellSignal && qty > 0) {
      const proceeds = qty * price * (1 - feeRate);
      if (price > entryPrice) wins++;
      closedTrades++;
      cash = proceeds;
      qty = 0;
      signals.push({
        timestamp: candles[i].timestamp,
        side: "SELL",
        price,
        equityAfter: cash,
      });
    }

    equityCurve.push({
      timestamp: candles[i].timestamp,
      equity: cash + qty * price,
    });
  }

  const finalEquity =
    equityCurve[equityCurve.length - 1]?.equity ?? initialCapital;
  let peak = initialCapital;
  let maxDrawdownPct = 0;
  for (const pt of equityCurve) {
    if (pt.equity > peak) peak = pt.equity;
    const dd = ((peak - pt.equity) / peak) * 100;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;
  }

  return {
    strategyName:
      strategy === "SMA_CROSSOVER"
        ? "SMA (9 / 21) Crossover"
        : "RSI (14) Mean Reversion",
    initialCapital,
    finalEquity,
    totalReturnPct: ((finalEquity - initialCapital) / initialCapital) * 100,
    maxDrawdownPct,
    winRatePct: closedTrades > 0 ? (wins / closedTrades) * 100 : 0,
    tradeCount: signals.length,
    equityCurve,
    signals,
  };
}

export function formatUsd(value: number, compact = false): string {
  if (compact && Math.abs(value) >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (compact && Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  const decimals = Math.abs(value) >= 1000 ? 2 : Math.abs(value) >= 10 ? 2 : 4;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatQty(value: number): string {
  if (value === 0) return "0";
  if (Math.abs(value) >= 100) return value.toFixed(2);
  if (Math.abs(value) >= 1) return value.toFixed(4);
  return value.toFixed(6);
}

export function formatPct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}
