import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PredictionRequest {
  model_id: string;
  features: number[];
  symbol: string;
  timeframe: string;
}

interface PredictionResponse {
  direction: 'buy' | 'sell' | 'hold';
  confidence: number;
  predicted_price?: number;
  reasoning: string;
}

function makePrediction(features: number[]): PredictionResponse {
  const rsi = features[5] * 100;
  const macd = features[6];
  const macdSignal = features[7];
  const bbWidth = features[8] * 100;
  const adx = features[10] * 100;
  const pricePositionSMA50 = features[14] * 100;
  const pricePositionSMA200 = features[15] * 100;
  const patternStrength = features[18] * 100;
  const patternType = features[19];

  let direction: 'buy' | 'sell' | 'hold' = 'hold';
  let confidence = 50;
  let reasoning = 'Neutral market conditions';

  const bullishSignals = [];
  const bearishSignals = [];

  if (rsi < 30) {
    bullishSignals.push('RSI oversold');
  } else if (rsi > 70) {
    bearishSignals.push('RSI overbought');
  }

  if (macd > macdSignal && macd > 0) {
    bullishSignals.push('Bullish MACD crossover');
  } else if (macd < macdSignal && macd < 0) {
    bearishSignals.push('Bearish MACD crossover');
  }

  if (pricePositionSMA50 < -2 && pricePositionSMA200 < -5) {
    bullishSignals.push('Price significantly below moving averages');
  } else if (pricePositionSMA50 > 2 && pricePositionSMA200 > 5) {
    bearishSignals.push('Price significantly above moving averages');
  }

  if (adx > 25) {
    if (pricePositionSMA50 > 0) {
      bullishSignals.push('Strong uptrend (ADX > 25)');
    } else {
      bearishSignals.push('Strong downtrend (ADX > 25)');
    }
  }

  if (patternType > 0.5 && patternStrength > 70) {
    bullishSignals.push('Strong bullish pattern detected');
  } else if (patternType < -0.5 && patternStrength > 70) {
    bearishSignals.push('Strong bearish pattern detected');
  }

  if (bbWidth > 3) {
    if (bullishSignals.length > bearishSignals.length) {
      bullishSignals.push('High volatility favors trend continuation');
    } else if (bearishSignals.length > bullishSignals.length) {
      bearishSignals.push('High volatility favors trend continuation');
    }
  }

  const bullishScore = bullishSignals.length;
  const bearishScore = bearishSignals.length;

  if (bullishScore > bearishScore && bullishScore >= 3) {
    direction = 'buy';
    confidence = Math.min(95, 60 + (bullishScore * 7));
    reasoning = `Bullish signals: ${bullishSignals.join(', ')}`;
  } else if (bearishScore > bullishScore && bearishScore >= 3) {
    direction = 'sell';
    confidence = Math.min(95, 60 + (bearishScore * 7));
    reasoning = `Bearish signals: ${bearishSignals.join(', ')}`;
  } else if (bullishScore > bearishScore) {
    direction = 'buy';
    confidence = 55;
    reasoning = `Mild bullish bias: ${bullishSignals.join(', ')}`;
  } else if (bearishScore > bullishScore) {
    direction = 'sell';
    confidence = 55;
    reasoning = `Mild bearish bias: ${bearishSignals.join(', ')}`;
  }

  return {
    direction,
    confidence,
    reasoning
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const requestData: PredictionRequest = await req.json();

    if (!requestData.features || requestData.features.length === 0) {
      return new Response(
        JSON.stringify({
          error: 'Features array is required',
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const prediction = makePrediction(requestData.features);

    return new Response(
      JSON.stringify(prediction),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('ML Prediction error:', error);
    return new Response(
      JSON.stringify({
        error: 'Error processing prediction request',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
