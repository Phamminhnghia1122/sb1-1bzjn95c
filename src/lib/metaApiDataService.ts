import MetaApi from 'metaapi.cloud-sdk';
import { supabase } from './supabase';

let metaApiInstance: MetaApi | null = null;

export interface HistoricalCandle {
  symbol: string;
  timeframe: string;
  open_time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  tick_volume: number;
  spread: number;
}

export interface DataFetchProgress {
  total: number;
  current: number;
  percentage: number;
  status: string;
}

function getMetaApiInstance(): MetaApi {
  if (!metaApiInstance) {
    const apiKey = import.meta.env.VITE_METAAPI_API_KEY;
    if (!apiKey) {
      throw new Error('MetaApi API key not configured');
    }
    metaApiInstance = new MetaApi(apiKey);
  }
  return metaApiInstance;
}

export async function fetchHistoricalData(
  accountId: string,
  symbol: string,
  timeframe: string,
  startDate: Date,
  endDate: Date,
  onProgress?: (progress: DataFetchProgress) => void
): Promise<HistoricalCandle[]> {
  try {
    const api = getMetaApiInstance();
    const account = await api.metatraderAccountApi.getAccount(accountId);

    if (account.state !== 'DEPLOYED') {
      await account.deploy();
      await account.waitDeployed();
    }

    await account.waitConnected();

    const connection = account.getRPCConnection();
    await connection.connect();
    await connection.waitSynchronized();

    const candles: HistoricalCandle[] = [];
    let currentDate = new Date(startDate);
    const chunkDays = timeframe === 'M15' ? 7 : timeframe === 'H1' ? 30 : 90;

    let totalChunks = 0;
    let processedChunks = 0;

    const tempDate = new Date(startDate);
    while (tempDate < endDate) {
      totalChunks++;
      tempDate.setDate(tempDate.getDate() + chunkDays);
    }

    while (currentDate < endDate) {
      const chunkEnd = new Date(currentDate);
      chunkEnd.setDate(chunkEnd.getDate() + chunkDays);

      if (chunkEnd > endDate) {
        chunkEnd.setTime(endDate.getTime());
      }

      onProgress?.({
        total: totalChunks,
        current: processedChunks,
        percentage: Math.round((processedChunks / totalChunks) * 100),
        status: `Đang tải dữ liệu ${symbol} ${timeframe} từ ${currentDate.toISOString().split('T')[0]}...`,
      });

      try {
        const data = await connection.getHistoricalCandles(symbol, timeframe, currentDate, chunkEnd);

        if (data && data.length > 0) {
          data.forEach((candle: any) => {
            candles.push({
              symbol,
              timeframe,
              open_time: candle.time,
              open: candle.open,
              high: candle.high,
              low: candle.low,
              close: candle.close,
              volume: candle.real_volume || 0,
              tick_volume: candle.tick_volume || 0,
              spread: candle.spread || 0,
            });
          });
        }
      } catch (err) {
        console.error(`Error fetching chunk ${currentDate} to ${chunkEnd}:`, err);
      }

      currentDate = chunkEnd;
      processedChunks++;

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    onProgress?.({
      total: totalChunks,
      current: totalChunks,
      percentage: 100,
      status: 'Hoàn thành!',
    });

    return candles;
  } catch (error) {
    console.error('Error fetching historical data from MetaApi:', error);
    throw error;
  }
}

export async function saveHistoricalData(candles: HistoricalCandle[]): Promise<boolean> {
  try {
    if (candles.length === 0) return false;

    const batchSize = 1000;
    for (let i = 0; i < candles.length; i += batchSize) {
      const batch = candles.slice(i, i + batchSize);

      const { error } = await supabase.from('historical_candles').upsert(
        batch.map((candle) => ({
          symbol: candle.symbol,
          timeframe: candle.timeframe,
          open_time: candle.open_time,
          open: candle.open,
          high: candle.high,
          low: candle.low,
          close: candle.close,
          volume: candle.volume,
          tick_volume: candle.tick_volume,
          spread: candle.spread,
        })),
        {
          onConflict: 'symbol,timeframe,open_time',
          ignoreDuplicates: true,
        }
      );

      if (error) {
        console.error('Error saving batch:', error);
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    return true;
  } catch (error) {
    console.error('Error saving historical data:', error);
    return false;
  }
}

export async function getAvailableHistoricalData(): Promise<
  Array<{ symbol: string; timeframe: string; start_date: string; end_date: string; count: number }>
> {
  try {
    const { data, error } = await supabase.rpc('get_historical_data_summary');

    if (error) {
      console.error('Error fetching historical data summary:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error getting available historical data:', error);
    return [];
  }
}

export async function deleteHistoricalData(
  symbol: string,
  timeframe: string,
  startDate?: Date,
  endDate?: Date
): Promise<boolean> {
  try {
    let query = supabase
      .from('historical_candles')
      .delete()
      .eq('symbol', symbol)
      .eq('timeframe', timeframe);

    if (startDate) {
      query = query.gte('open_time', startDate.toISOString());
    }

    if (endDate) {
      query = query.lte('open_time', endDate.toISOString());
    }

    const { error } = await query;

    if (error) {
      console.error('Error deleting historical data:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error deleting historical data:', error);
    return false;
  }
}

export function validateDataQuality(candles: HistoricalCandle[]): {
  valid: boolean;
  issues: string[];
  stats: {
    totalCandles: number;
    gaps: number;
    suspiciousPrices: number;
    zeroVolumes: number;
  };
} {
  const issues: string[] = [];
  let gaps = 0;
  let suspiciousPrices = 0;
  let zeroVolumes = 0;

  if (candles.length === 0) {
    return {
      valid: false,
      issues: ['No candles to validate'],
      stats: { totalCandles: 0, gaps: 0, suspiciousPrices: 0, zeroVolumes: 0 },
    };
  }

  for (let i = 1; i < candles.length; i++) {
    const prev = candles[i - 1];
    const curr = candles[i];

    const prevTime = new Date(prev.open_time).getTime();
    const currTime = new Date(curr.open_time).getTime();
    const expectedGap = getExpectedGap(prev.timeframe);

    if (currTime - prevTime > expectedGap * 2) {
      gaps++;
    }

    if (curr.high < curr.low || curr.close < curr.low || curr.close > curr.high) {
      suspiciousPrices++;
    }

    if (curr.volume === 0 && curr.tick_volume === 0) {
      zeroVolumes++;
    }
  }

  if (gaps > candles.length * 0.05) {
    issues.push(`Có ${gaps} gaps trong dữ liệu (${((gaps / candles.length) * 100).toFixed(1)}%)`);
  }

  if (suspiciousPrices > 0) {
    issues.push(`Có ${suspiciousPrices} nến có giá bất thường`);
  }

  if (zeroVolumes > candles.length * 0.1) {
    issues.push(
      `Có ${zeroVolumes} nến không có volume (${((zeroVolumes / candles.length) * 100).toFixed(1)}%)`
    );
  }

  return {
    valid: issues.length === 0,
    issues,
    stats: {
      totalCandles: candles.length,
      gaps,
      suspiciousPrices,
      zeroVolumes,
    },
  };
}

function getExpectedGap(timeframe: string): number {
  const gaps: Record<string, number> = {
    M1: 60 * 1000,
    M5: 5 * 60 * 1000,
    M15: 15 * 60 * 1000,
    M30: 30 * 60 * 1000,
    H1: 60 * 60 * 1000,
    H4: 4 * 60 * 60 * 1000,
    D1: 24 * 60 * 60 * 1000,
  };

  return gaps[timeframe] || 60 * 60 * 1000;
}
