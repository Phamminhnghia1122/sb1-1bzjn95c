import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Brain, Zap, Target } from 'lucide-react';

type Prediction = {
  signal: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  reasoning: string;
  topFeatures: Array<{ name: string; value: number; importance: number }>;
  timestamp: Date;
};

type Props = {
  botId: string;
  symbol: string;
};

export function MLPredictionPanel({ botId, symbol }: Props) {
  const [prediction, setPrediction] = useState<Prediction>({
    signal: 'HOLD',
    confidence: 0,
    reasoning: 'Loading prediction...',
    topFeatures: [],
    timestamp: new Date(),
  });
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    generateMockPrediction();
    const interval = setInterval(generateMockPrediction, 60000);
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 60 : prev - 1));
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(countdownInterval);
    };
  }, [botId]);

  const generateMockPrediction = () => {
    const signals: Array<'BUY' | 'SELL' | 'HOLD'> = ['BUY', 'SELL', 'HOLD'];
    const signal = signals[Math.floor(Math.random() * signals.length)];
    const confidence = 65 + Math.random() * 30;

    const features = [
      { name: 'RSI Momentum', value: 45.2, importance: 0.92 },
      { name: 'MACD Crossover', value: 0.0023, importance: 0.87 },
      { name: 'Bollinger Position', value: 0.76, importance: 0.81 },
      { name: 'Volume Spike', value: 1.34, importance: 0.76 },
      { name: 'Trend Strength', value: 0.68, importance: 0.71 },
    ];

    const reasonings = {
      BUY: 'Bullish momentum detected with strong RSI divergence and volume confirmation',
      SELL: 'Bearish pattern forming with overbought conditions and weakening trend',
      HOLD: 'Mixed signals detected, waiting for clearer market direction',
    };

    setPrediction({
      signal,
      confidence,
      reasoning: reasonings[signal],
      topFeatures: features,
      timestamp: new Date(),
    });
    setCountdown(60);
  };

  const getSignalIcon = () => {
    switch (prediction.signal) {
      case 'BUY':
        return <TrendingUp className="w-8 h-8" />;
      case 'SELL':
        return <TrendingDown className="w-8 h-8" />;
      case 'HOLD':
        return <Minus className="w-8 h-8" />;
    }
  };

  const getSignalColor = () => {
    switch (prediction.signal) {
      case 'BUY':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'SELL':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'HOLD':
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getConfidenceColor = () => {
    if (prediction.confidence >= 80) return 'bg-green-500';
    if (prediction.confidence >= 65) return 'bg-blue-500';
    return 'bg-amber-500';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Brain className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-900">AI Prediction</h2>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Zap className="w-4 h-4" />
          Next update: {countdown}s
        </div>
      </div>

      <div className={`border-2 rounded-lg p-6 mb-6 ${getSignalColor()}`}>
        <div className="flex items-center gap-4 mb-4">
          {getSignalIcon()}
          <div>
            <div className="text-3xl font-bold">{prediction.signal} SIGNAL</div>
            <div className="text-sm opacity-75">
              {prediction.timestamp.toLocaleTimeString()}
            </div>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Confidence</span>
            <span className="text-lg font-bold">{prediction.confidence.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-white/50 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${getConfidenceColor()}`}
              style={{ width: `${prediction.confidence}%` }}
            />
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Target className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{prediction.reasoning}</p>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">
          Top Influential Features
        </h3>
        <div className="space-y-3">
          {prediction.topFeatures.map((feature, idx) => (
            <div key={idx}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-700">{feature.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">
                    {feature.value.toFixed(4)}
                  </span>
                  <span className="text-xs text-gray-500">
                    ({(feature.importance * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="bg-blue-600 h-1.5 rounded-full"
                  style={{ width: `${feature.importance * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
