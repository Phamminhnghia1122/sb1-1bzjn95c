export interface CandleData {
  open_time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalIndicators {
  sma_9: number;
  sma_21: number;
  sma_50: number;
  sma_200: number;
  ema_9: number;
  ema_21: number;
  rsi_14: number;
  macd: number;
  macd_signal: number;
  macd_histogram: number;
  bb_upper: number;
  bb_middle: number;
  bb_lower: number;
  bb_width: number;
  atr_14: number;
  adx_14: number;
  cci_20: number;
  stoch_k: number;
  stoch_d: number;
}

export interface MarketFeatures {
  price_position_sma50: number;
  price_position_sma200: number;
  price_vs_bb_upper: number;
  price_vs_bb_lower: number;
  volatility_percentile: number;
  trend_strength: string;
  market_regime: string;
  session: string;
  hour_of_day: number;
  day_of_week: number;
}

export interface CandlestickPattern {
  name: string;
  type: 'bullish' | 'bearish' | 'neutral';
  strength: number;
  reliability: number;
}

export function calculateSMA(data: number[], period: number): number {
  if (data.length < period) return data[data.length - 1] || 0;
  const slice = data.slice(-period);
  return slice.reduce((sum, val) => sum + val, 0) / period;
}

export function calculateEMA(data: number[], period: number): number {
  if (data.length < period) return data[data.length - 1] || 0;

  const multiplier = 2 / (period + 1);
  let ema = calculateSMA(data.slice(0, period), period);

  for (let i = period; i < data.length; i++) {
    ema = (data[i] - ema) * multiplier + ema;
  }

  return ema;
}

export function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50;

  const changes = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }

  const gains = changes.slice(-period).map(c => c > 0 ? c : 0);
  const losses = changes.slice(-period).map(c => c < 0 ? Math.abs(c) : 0);

  const avgGain = gains.reduce((sum, g) => sum + g, 0) / period;
  const avgLoss = losses.reduce((sum, l) => sum + l, 0) / period;

  if (avgLoss === 0) return 100;

  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

export function calculateMACD(prices: number[]): {
  macd: number;
  signal: number;
  histogram: number;
} {
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  const macd = ema12 - ema26;

  const macdValues = [macd];
  const signal = calculateEMA(macdValues, 9);
  const histogram = macd - signal;

  return { macd, signal, histogram };
}

export function calculateBollingerBands(prices: number[], period: number = 20, stdDev: number = 2): {
  upper: number;
  middle: number;
  lower: number;
  width: number;
} {
  const middle = calculateSMA(prices, period);
  const slice = prices.slice(-period);

  const variance = slice.reduce((sum, price) => {
    return sum + Math.pow(price - middle, 2);
  }, 0) / period;

  const standardDeviation = Math.sqrt(variance);
  const upper = middle + (standardDeviation * stdDev);
  const lower = middle - (standardDeviation * stdDev);
  const width = ((upper - lower) / middle) * 100;

  return { upper, middle, lower, width };
}

export function calculateATR(candles: CandleData[], period: number = 14): number {
  if (candles.length < period) return 0;

  const trueRanges = [];
  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;

    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trueRanges.push(tr);
  }

  return calculateSMA(trueRanges, period);
}

export function calculateADX(candles: CandleData[], period: number = 14): number {
  if (candles.length < period + 1) return 0;

  const plusDM = [];
  const minusDM = [];

  for (let i = 1; i < candles.length; i++) {
    const highDiff = candles[i].high - candles[i - 1].high;
    const lowDiff = candles[i - 1].low - candles[i].low;

    plusDM.push(highDiff > lowDiff && highDiff > 0 ? highDiff : 0);
    minusDM.push(lowDiff > highDiff && lowDiff > 0 ? lowDiff : 0);
  }

  const atr = calculateATR(candles, period);
  if (atr === 0) return 0;

  const plusDI = (calculateSMA(plusDM, period) / atr) * 100;
  const minusDI = (calculateSMA(minusDM, period) / atr) * 100;

  const diDiff = Math.abs(plusDI - minusDI);
  const diSum = plusDI + minusDI;

  if (diSum === 0) return 0;

  const dx = (diDiff / diSum) * 100;
  return dx;
}

export function calculateCCI(candles: CandleData[], period: number = 20): number {
  if (candles.length < period) return 0;

  const typicalPrices = candles.map(c => (c.high + c.low + c.close) / 3);
  const sma = calculateSMA(typicalPrices, period);

  const slice = typicalPrices.slice(-period);
  const meanDeviation = slice.reduce((sum, tp) => sum + Math.abs(tp - sma), 0) / period;

  if (meanDeviation === 0) return 0;

  const currentTP = typicalPrices[typicalPrices.length - 1];
  return (currentTP - sma) / (0.015 * meanDeviation);
}

export function calculateStochastic(candles: CandleData[], period: number = 14): {
  k: number;
  d: number;
} {
  if (candles.length < period) return { k: 50, d: 50 };

  const slice = candles.slice(-period);
  const currentClose = candles[candles.length - 1].close;
  const lowestLow = Math.min(...slice.map(c => c.low));
  const highestHigh = Math.max(...slice.map(c => c.high));

  const k = ((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100;
  const d = k;

  return { k: isNaN(k) ? 50 : k, d: isNaN(d) ? 50 : d };
}

export function calculateTechnicalIndicators(candles: CandleData[]): TechnicalIndicators {
  const closes = candles.map(c => c.close);
  const macd = calculateMACD(closes);
  const bb = calculateBollingerBands(closes);
  const stoch = calculateStochastic(candles);

  return {
    sma_9: calculateSMA(closes, 9),
    sma_21: calculateSMA(closes, 21),
    sma_50: calculateSMA(closes, 50),
    sma_200: calculateSMA(closes, 200),
    ema_9: calculateEMA(closes, 9),
    ema_21: calculateEMA(closes, 21),
    rsi_14: calculateRSI(closes, 14),
    macd: macd.macd,
    macd_signal: macd.signal,
    macd_histogram: macd.histogram,
    bb_upper: bb.upper,
    bb_middle: bb.middle,
    bb_lower: bb.lower,
    bb_width: bb.width,
    atr_14: calculateATR(candles, 14),
    adx_14: calculateADX(candles, 14),
    cci_20: calculateCCI(candles, 20),
    stoch_k: stoch.k,
    stoch_d: stoch.d
  };
}

export function detectCandlestickPattern(candles: CandleData[]): CandlestickPattern | null {
  if (candles.length < 3) return null;

  const current = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const prev2 = candles[candles.length - 3];

  const currentBody = Math.abs(current.close - current.open);
  const currentRange = current.high - current.low;
  const prevBody = Math.abs(prev.close - prev.open);

  if (currentBody < currentRange * 0.1) {
    return {
      name: 'doji',
      type: 'neutral',
      strength: 60,
      reliability: 70
    };
  }

  if (current.close > current.open && current.close > prev.open && current.open < prev.close && currentBody > prevBody) {
    return {
      name: 'bullish_engulfing',
      type: 'bullish',
      strength: 85,
      reliability: 80
    };
  }

  if (current.close < current.open && current.close < prev.open && current.open > prev.close && currentBody > prevBody) {
    return {
      name: 'bearish_engulfing',
      type: 'bearish',
      strength: 85,
      reliability: 80
    };
  }

  const lowerWick = current.close > current.open ? current.open - current.low : current.close - current.low;
  const upperWick = current.close > current.open ? current.high - current.close : current.high - current.open;

  if (lowerWick > currentBody * 2 && upperWick < currentBody * 0.3) {
    return {
      name: 'hammer',
      type: 'bullish',
      strength: 75,
      reliability: 75
    };
  }

  if (upperWick > currentBody * 2 && lowerWick < currentBody * 0.3) {
    return {
      name: 'shooting_star',
      type: 'bearish',
      strength: 75,
      reliability: 75
    };
  }

  return null;
}

export function calculateMarketFeatures(
  candles: CandleData[],
  indicators: TechnicalIndicators
): MarketFeatures {
  const currentPrice = candles[candles.length - 1].close;
  const currentTime = new Date(candles[candles.length - 1].open_time);

  const pricePositionSMA50 = ((currentPrice - indicators.sma_50) / indicators.sma_50) * 100;
  const pricePositionSMA200 = ((currentPrice - indicators.sma_200) / indicators.sma_200) * 100;
  const priceVsBBUpper = ((indicators.bb_upper - currentPrice) / currentPrice) * 100;
  const priceVsBBLower = ((currentPrice - indicators.bb_lower) / currentPrice) * 100;

  const hour = currentTime.getUTCHours();
  let session = 'asian';
  if (hour >= 7 && hour < 16) session = 'london';
  if (hour >= 13 && hour < 22) session = hour >= 13 && hour < 16 ? 'overlap' : 'ny';

  let trendStrength = 'weak';
  if (indicators.adx_14 > 25) trendStrength = 'strong';
  else if (indicators.adx_14 > 20) trendStrength = 'moderate';

  let marketRegime = 'ranging';
  if (indicators.adx_14 > 25) {
    if (indicators.rsi_14 > 50 && currentPrice > indicators.sma_50) {
      marketRegime = 'trending_up';
    } else if (indicators.rsi_14 < 50 && currentPrice < indicators.sma_50) {
      marketRegime = 'trending_down';
    }
  }

  return {
    price_position_sma50: pricePositionSMA50,
    price_position_sma200: pricePositionSMA200,
    price_vs_bb_upper: priceVsBBUpper,
    price_vs_bb_lower: priceVsBBLower,
    volatility_percentile: indicators.atr_14,
    trend_strength: trendStrength,
    market_regime: marketRegime,
    session: session,
    hour_of_day: hour,
    day_of_week: currentTime.getUTCDay()
  };
}

export function prepareMLFeatureVector(
  candles: CandleData[],
  newsEvents: any[] = []
): number[] {
  const indicators = calculateTechnicalIndicators(candles);
  const marketFeatures = calculateMarketFeatures(candles, indicators);
  const pattern = detectCandlestickPattern(candles);

  const newsScore = newsEvents.reduce((score, event) => {
    const impactValue = event.impact === 'high' ? 3 : event.impact === 'medium' ? 2 : 1;
    const sentimentValue = event.sentiment_score || 0;
    return score + (impactValue * sentimentValue);
  }, 0);

  return [
    indicators.sma_9,
    indicators.sma_21,
    indicators.sma_50,
    indicators.ema_9,
    indicators.ema_21,
    indicators.rsi_14 / 100,
    indicators.macd,
    indicators.macd_signal,
    indicators.bb_width / 100,
    indicators.atr_14,
    indicators.adx_14 / 100,
    indicators.cci_20 / 200,
    indicators.stoch_k / 100,
    indicators.stoch_d / 100,
    marketFeatures.price_position_sma50 / 100,
    marketFeatures.price_position_sma200 / 100,
    marketFeatures.hour_of_day / 24,
    marketFeatures.day_of_week / 7,
    pattern ? pattern.strength / 100 : 0,
    pattern?.type === 'bullish' ? 1 : pattern?.type === 'bearish' ? -1 : 0,
    newsScore / 10,
    candles[candles.length - 1].volume,
  ];
}

export function normalizeFeatures(features: number[]): number[] {
  return features.map(f => {
    if (isNaN(f) || !isFinite(f)) return 0;
    return Math.max(-1, Math.min(1, f));
  });
}
