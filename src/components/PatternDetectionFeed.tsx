import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertCircle, TrendingUp } from 'lucide-react';

type Pattern = {
  id: string;
  name: string;
  detected: Date;
  reliability: number;
  historicalWinRate: number;
  direction: 'bullish' | 'bearish' | 'neutral';
  strength: 'strong' | 'moderate' | 'weak';
};

type Props = {
  botId: string;
};

export function PatternDetectionFeed({ botId }: Props) {
  const [patterns, setPatterns] = useState<Pattern[]>([]);

  useEffect(() => {
    generateMockPatterns();
    const interval = setInterval(generateMockPatterns, 30000);
    return () => clearInterval(interval);
  }, [botId]);

  const generateMockPatterns = () => {
    const patternNames = [
      'Bullish Engulfing',
      'Hammer',
      'Morning Star',
      'Three White Soldiers',
      'Inverse Head & Shoulders',
      'Golden Cross',
      'Cup and Handle',
      'Ascending Triangle',
    ];

    const newPatterns: Pattern[] = Array.from({ length: 3 }, (_, i) => ({
      id: `pattern-${Date.now()}-${i}`,
      name: patternNames[Math.floor(Math.random() * patternNames.length)],
      detected: new Date(),
      reliability: 70 + Math.random() * 25,
      historicalWinRate: 55 + Math.random() * 30,
      direction: ['bullish', 'bearish', 'neutral'][
        Math.floor(Math.random() * 3)
      ] as 'bullish' | 'bearish' | 'neutral',
      strength: ['strong', 'moderate', 'weak'][
        Math.floor(Math.random() * 3)
      ] as 'strong' | 'moderate' | 'weak',
    }));

    setPatterns((prev) => [...newPatterns, ...prev].slice(0, 8));
  };

  const getDirectionColor = (direction: string) => {
    switch (direction) {
      case 'bullish':
        return 'text-green-600 bg-green-50';
      case 'bearish':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getStrengthIcon = (strength: string) => {
    switch (strength) {
      case 'strong':
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'moderate':
        return <Activity className="w-4 h-4 text-blue-600" />;
      case 'weak':
        return <AlertCircle className="w-4 h-4 text-gray-600" />;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <TrendingUp className="w-6 h-6 text-blue-600" />
        <h2 className="text-xl font-bold text-gray-900">Pattern Detection</h2>
        <span className="ml-auto px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
          {patterns.length} detected
        </span>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {patterns.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>Scanning for patterns...</p>
          </div>
        ) : (
          patterns.map((pattern) => (
            <div
              key={pattern.id}
              className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {getStrengthIcon(pattern.strength)}
                  <span className="font-semibold text-gray-900">{pattern.name}</span>
                </div>
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${getDirectionColor(
                    pattern.direction
                  )}`}
                >
                  {pattern.direction}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <div className="text-xs text-gray-600 mb-1">Reliability</div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${pattern.reliability}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {pattern.reliability.toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-gray-600 mb-1">Historical Win Rate</div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${pattern.historicalWinRate}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {pattern.historicalWinRate.toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-2 text-xs text-gray-500">
                Detected {pattern.detected.toLocaleTimeString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
