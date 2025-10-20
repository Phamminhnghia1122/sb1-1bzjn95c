import { useMemo } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Activity, TrendingUp } from 'lucide-react';

type Props = {
  botId: string;
};

export function MLPerformanceChart({ botId }: Props) {
  const accuracyData = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => ({
      hour: `${i}:00`,
      accuracy: 65 + Math.random() * 20,
      predictions: Math.floor(20 + Math.random() * 30),
    }));
  }, [botId]);

  const confidenceDistribution = useMemo(() => {
    return [
      { range: '0-20%', count: 2 },
      { range: '20-40%', count: 5 },
      { range: '40-60%', count: 12 },
      { range: '60-80%', count: 28 },
      { range: '80-100%', count: 15 },
    ];
  }, [botId]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <Activity className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-900">Prediction Accuracy (24h)</h2>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={accuracyData}>
            <defs>
              <linearGradient id="colorAccuracy" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="hour" stroke="#6B7280" fontSize={12} />
            <YAxis stroke="#6B7280" fontSize={12} domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
              }}
            />
            <Area
              type="monotone"
              dataKey="accuracy"
              stroke="#3B82F6"
              strokeWidth={2}
              fill="url(#colorAccuracy)"
              name="Accuracy %"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp className="w-6 h-6 text-green-600" />
            <h3 className="text-lg font-bold text-gray-900">Win Rate by Confidence</h3>
          </div>

          <div className="space-y-4">
            {[
              { band: 'High (80-100%)', winRate: 78.5, trades: 42 },
              { band: 'Medium (60-80%)', winRate: 68.3, trades: 89 },
              { band: 'Low (40-60%)', winRate: 52.1, trades: 34 },
            ].map((item, idx) => (
              <div key={idx}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{item.band}</span>
                  <span className="text-sm text-gray-600">{item.trades} trades</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-green-600 h-3 rounded-full"
                      style={{ width: `${item.winRate}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold text-gray-900 w-12">
                    {item.winRate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-6">
            Confidence Distribution
          </h3>

          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={confidenceDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="range" stroke="#6B7280" fontSize={12} />
              <YAxis stroke="#6B7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#8B5CF6"
                strokeWidth={2}
                dot={{ fill: '#8B5CF6', r: 4 }}
                name="Predictions"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
