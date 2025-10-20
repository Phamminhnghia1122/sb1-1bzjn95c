import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  TrendingUp,
  Users,
  DollarSign,
  Activity,
  BarChart3,
  Calendar,
  Target,
  Award,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

interface AnalyticsSummary {
  total_ml_bots: number;
  total_trial_users: number;
  total_conversions: number;
  total_revenue: number;
  conversion_rate: number;
  avg_win_rate: number;
  total_profit: number;
  period_days: number;
}

interface DailyAnalytics {
  date: string;
  total_ml_bots_created: number;
  total_conversions: number;
  total_revenue: number;
  avg_win_rate: number;
}

interface UserAnalytics {
  id: string;
  user_id: string;
  created_at: string;
  trial_started_at: string;
  first_win_at: string | null;
  converted_at: string | null;
  payment_amount: number | null;
  total_trades: number;
  winning_trades: number;
  current_profit: number;
  is_active: boolean;
  profiles: {
    full_name: string | null;
    email: string;
  };
}

export function AdminMLAnalytics() {
  const [loading, setLoading] = useState(true);
  const [periodDays, setPeriodDays] = useState(30);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [dailyData, setDailyData] = useState<DailyAnalytics[]>([]);
  const [topUsers, setTopUsers] = useState<UserAnalytics[]>([]);

  useEffect(() => {
    loadAnalytics();
  }, [periodDays]);

  async function loadAnalytics() {
    setLoading(true);
    try {
      const [summaryData, dailyData, usersData] = await Promise.all([
        supabase.rpc('get_ml_bot_analytics_summary', { p_days: periodDays }),
        supabase
          .from('ml_bot_analytics')
          .select('*')
          .gte('date', new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000).toISOString())
          .order('date', { ascending: true }),
        supabase
          .from('ml_bot_user_analytics')
          .select(`
            *,
            profiles:user_id (full_name, email)
          `)
          .eq('is_active', true)
          .order('current_profit', { ascending: false })
          .limit(10)
      ]);

      if (summaryData.data) setSummary(summaryData.data);
      if (dailyData.data) setDailyData(dailyData.data);
      if (usersData.data) setTopUsers(usersData.data as any);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value.toFixed(2)}%`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-blue-600" />
            ML Bot Analytics
          </h2>
          <p className="text-gray-600 mt-1">Track performance, conversions, and revenue</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">Period:</span>
          <select
            value={periodDays}
            onChange={(e) => setPeriodDays(Number(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        </div>
      </div>

      {summary && (
        <>
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-blue-100 text-sm">Total ML Bots</span>
                <Activity className="w-6 h-6 text-blue-100" />
              </div>
              <p className="text-3xl font-bold mb-1">{summary.total_ml_bots}</p>
              <p className="text-blue-100 text-xs">Created in {periodDays} days</p>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-green-100 text-sm">Total Revenue</span>
                <DollarSign className="w-6 h-6 text-green-100" />
              </div>
              <p className="text-3xl font-bold mb-1">{formatCurrency(summary.total_revenue)}</p>
              <p className="text-green-100 text-xs">From {summary.total_conversions} conversions</p>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-purple-100 text-sm">Conversion Rate</span>
                <Target className="w-6 h-6 text-purple-100" />
              </div>
              <p className="text-3xl font-bold mb-1">{formatPercent(summary.conversion_rate)}</p>
              <p className="text-purple-100 text-xs">
                {summary.total_conversions} / {summary.total_trial_users} trials
              </p>
            </div>

            <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-amber-100 text-sm">Avg Win Rate</span>
                <Award className="w-6 h-6 text-amber-100" />
              </div>
              <p className="text-3xl font-bold mb-1">{formatPercent(summary.avg_win_rate)}</p>
              <p className="text-amber-100 text-xs">Across all active bots</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                ML Bot Creation Trend
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                    formatter={(value: number) => [value, 'Bots']}
                  />
                  <Line
                    type="monotone"
                    dataKey="total_ml_bots_created"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    dot={{ fill: '#3B82F6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                Revenue Trend
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                    formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                  />
                  <Bar dataKey="total_revenue" fill="#10B981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              Top Performing Users
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Trades
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Win Rate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Profit
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {topUsers.map((user) => {
                    const winRate = user.total_trades > 0
                      ? (user.winning_trades / user.total_trades) * 100
                      : 0;
                    const isProfitable = user.current_profit > 0;

                    return (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="font-medium text-gray-900">
                              {user.profiles?.full_name || 'Unknown'}
                            </div>
                            <div className="text-sm text-gray-500">{user.profiles?.email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(user.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {user.total_trades}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                              winRate >= 60
                                ? 'bg-green-100 text-green-700'
                                : winRate >= 50
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {formatPercent(winRate)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div
                            className={`flex items-center gap-1 font-medium ${
                              isProfitable ? 'text-green-600' : 'text-red-600'
                            }`}
                          >
                            {isProfitable ? (
                              <ArrowUp className="w-4 h-4" />
                            ) : (
                              <ArrowDown className="w-4 h-4" />
                            )}
                            {formatCurrency(Math.abs(user.current_profit))}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                              user.converted_at
                                ? 'bg-green-100 text-green-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {user.converted_at ? 'Paid' : 'Trial'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {topUsers.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <p>No active ML bots yet</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
