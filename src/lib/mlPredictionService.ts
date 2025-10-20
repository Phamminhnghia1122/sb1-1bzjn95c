import { supabase } from './supabase';
import { prepareMLFeatureVector, normalizeFeatures, CandleData } from './mlFeatures';

export interface MLPrediction {
  direction: 'buy' | 'sell' | 'hold';
  confidence: number;
  predictedPrice?: number;
  features: number[];
  modelId?: string;
  reasoning?: string;
}

export interface MLModelConfig {
  modelId?: string;
  confidenceThreshold: number;
  useNewsFilter: boolean;
  usePatternDetection: boolean;
  modelType: 'lstm' | 'cnn_lstm' | 'dqn' | 'ensemble';
}

export class MLPredictionService {
  private config: MLModelConfig;

  constructor(config: MLModelConfig) {
    this.config = config;
  }

  async predict(
    symbol: string,
    timeframe: string,
    candles: CandleData[],
    newsEvents: any[] = []
  ): Promise<MLPrediction> {
    try {
      const features = prepareMLFeatureVector(candles, newsEvents);
      const normalizedFeatures = normalizeFeatures(features);

      let prediction: MLPrediction;

      if (this.config.modelId) {
        prediction = await this.predictWithModel(
          this.config.modelId,
          normalizedFeatures,
          symbol,
          timeframe
        );
      } else {
        prediction = this.fallbackPrediction(normalizedFeatures, candles);
      }

      if (prediction.confidence < this.config.confidenceThreshold) {
        return {
          direction: 'hold',
          confidence: prediction.confidence,
          features: normalizedFeatures,
          reasoning: `Confidence ${prediction.confidence}% below threshold ${this.config.confidenceThreshold}%`
        };
      }

      return prediction;
    } catch (error) {
      console.error('ML Prediction error:', error);
      throw error;
    }
  }

  private async predictWithModel(
    modelId: string,
    features: number[],
    symbol: string,
    timeframe: string
  ): Promise<MLPrediction> {
    try {
      const { data: model, error: modelError } = await supabase
        .from('ml_models')
        .select('*')
        .eq('id', modelId)
        .eq('status', 'production')
        .maybeSingle();

      if (modelError || !model) {
        throw new Error('Model not found or not in production');
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ml-predict`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model_id: modelId,
          features,
          symbol,
          timeframe
        })
      });

      if (!response.ok) {
        throw new Error('ML API request failed');
      }

      const result = await response.json();

      const prediction: MLPrediction = {
        direction: result.direction,
        confidence: result.confidence,
        predictedPrice: result.predicted_price,
        features,
        modelId,
        reasoning: result.reasoning
      };

      await this.logPrediction(modelId, null, symbol, timeframe, prediction);

      return prediction;
    } catch (error) {
      console.error('Model prediction error:', error);
      return this.fallbackPrediction(features, []);
    }
  }

  private fallbackPrediction(features: number[], candles: CandleData[]): MLPrediction {
    const rsi = features[5] * 100;
    const macd = features[6];
    const pricePositionSMA50 = features[14] * 100;

    let direction: 'buy' | 'sell' | 'hold' = 'hold';
    let confidence = 50;
    let reasoning = 'Technical analysis based prediction';

    if (rsi < 30 && macd > 0 && pricePositionSMA50 < 0) {
      direction = 'buy';
      confidence = 65;
      reasoning = 'Oversold RSI + Bullish MACD + Price below SMA50';
    } else if (rsi > 70 && macd < 0 && pricePositionSMA50 > 0) {
      direction = 'sell';
      confidence = 65;
      reasoning = 'Overbought RSI + Bearish MACD + Price above SMA50';
    } else if (rsi < 40 && macd > 0) {
      direction = 'buy';
      confidence = 55;
      reasoning = 'Slightly oversold + Bullish MACD';
    } else if (rsi > 60 && macd < 0) {
      direction = 'sell';
      confidence = 55;
      reasoning = 'Slightly overbought + Bearish MACD';
    }

    return {
      direction,
      confidence,
      features,
      reasoning
    };
  }

  private async logPrediction(
    modelId: string,
    botId: string | null,
    symbol: string,
    timeframe: string,
    prediction: MLPrediction
  ): Promise<void> {
    try {
      await supabase.from('ml_predictions').insert({
        model_id: modelId,
        bot_id: botId,
        symbol,
        timeframe,
        prediction_type: 'direction',
        confidence_score: prediction.confidence,
        features_used: { features: prediction.features },
        predicted_direction: prediction.direction,
        predicted_price: prediction.predictedPrice
      });
    } catch (error) {
      console.error('Error logging prediction:', error);
    }
  }

  async getModelPerformance(modelId: string): Promise<{
    accuracy: number;
    totalPredictions: number;
    correctPredictions: number;
  }> {
    try {
      const { data: predictions, error } = await supabase
        .from('ml_predictions')
        .select('correct')
        .eq('model_id', modelId)
        .not('correct', 'is', null);

      if (error || !predictions) {
        return { accuracy: 0, totalPredictions: 0, correctPredictions: 0 };
      }

      const total = predictions.length;
      const correct = predictions.filter(p => p.correct).length;
      const accuracy = total > 0 ? (correct / total) * 100 : 0;

      return {
        accuracy,
        totalPredictions: total,
        correctPredictions: correct
      };
    } catch (error) {
      console.error('Error getting model performance:', error);
      return { accuracy: 0, totalPredictions: 0, correctPredictions: 0 };
    }
  }

  async getPatternPerformance(
    patternName: string,
    symbol: string,
    timeframe: string
  ): Promise<{
    winRate: number;
    totalOccurrences: number;
    avgProfit: number;
  }> {
    try {
      const { data, error } = await supabase
        .from('pattern_performance')
        .select('win_rate, total_occurrences, avg_profit')
        .eq('pattern_name', patternName)
        .eq('symbol', symbol)
        .eq('timeframe', timeframe)
        .maybeSingle();

      if (error || !data) {
        return { winRate: 0, totalOccurrences: 0, avgProfit: 0 };
      }

      return {
        winRate: data.win_rate || 0,
        totalOccurrences: data.total_occurrences || 0,
        avgProfit: data.avg_profit || 0
      };
    } catch (error) {
      console.error('Error getting pattern performance:', error);
      return { winRate: 0, totalOccurrences: 0, avgProfit: 0 };
    }
  }

  async getNewsImpact(currency: string, hoursAhead: number = 24): Promise<any[]> {
    try {
      const now = new Date();
      const futureTime = new Date(now.getTime() + hoursAhead * 60 * 60 * 1000);

      const { data: newsEvents, error } = await supabase
        .from('news_events')
        .select('*')
        .eq('currency', currency)
        .gte('event_date', now.toISOString())
        .lte('event_date', futureTime.toISOString())
        .eq('impact', 'high')
        .order('event_date', { ascending: true });

      if (error) {
        console.error('Error fetching news:', error);
        return [];
      }

      return newsEvents || [];
    } catch (error) {
      console.error('Error getting news impact:', error);
      return [];
    }
  }

  async getBestModels(limit: number = 5): Promise<any[]> {
    try {
      const { data: models, error } = await supabase
        .from('ml_models')
        .select('*')
        .eq('status', 'production')
        .order('sharpe_ratio', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching best models:', error);
        return [];
      }

      return models || [];
    } catch (error) {
      console.error('Error getting best models:', error);
      return [];
    }
  }
}

export function createMLPredictionService(config: MLModelConfig): MLPredictionService {
  return new MLPredictionService(config);
}
