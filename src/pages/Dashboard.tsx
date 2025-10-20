import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';
import {
  Bot,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  Plus,
  Play,
  Pause,
  AlertTriangle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function Dashboard() {
  const { user } = useAuth();
  const { bots, setBots, mt5Accounts, setMT5Accounts, trades, setTrades } = useStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalProfit: 0,
    winRate: 0,
    activeBots: 0,
    totalTrades: 0
  });

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    try {
      const [botsData, accountsData, tradesData] = await Promise.all([
        supabase.from('bots').select('*').eq('user_id', user.id),
        supabase.from('mt5_accounts').select('*').eq('user_id', user.id),
        supabase.from('trades').select('*').order('created_at', { ascending: false }).limit(100)
      ]);

      if (botsData.data) setBots(botsData.data);
      if (accountsData.data) setMT5Accounts(accountsData.data);
      if (tradesData.data) {
        const userTrades = tradesData.data.filter(trade =>
          botsData.data?.some(bot => bot.id === trade.bot_id)
        );
        setTrades(userTrades);

        const closedTrades = userTrades.filter(t => t.status === 'closed');
        const winningTrades = closedTrades.filter(t => (t.profit || 0) > 0);
        const totalProfit = closedTrades.reduce((sum, t) => sum + (t.profit || 0), 0);

        setStats({
          totalProfit,
          winRate: closedTrades.length > 0 ? (winningTrades.length / closedTrades.length) * 100 : 0,
          activeBots: botsData.data?.filter(b => b.status === 'active').length || 0,
          totalTrades: closedTrades.length
        });
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const equityData = trades
    .filter(t => t.status === 'closed')
    .slice(0, 20)
    .reverse()
    .map((trade, index) => ({
      name: `Trade ${index + 1}`,
      equity: trades.slice(0, index + 1).reduce((sum, t) => sum + (t.profit || 0), 10000)
    }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Tổng quan hoạt động trading của bạn</p>
        </div>
        <Link
          to="/bots/new"
          className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
        >
          <Plus className="w-5 h-5" />
          Tạo Bot Mới
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tổng Lợi Nhuận</p>
              <p className={`text-2xl font-bold mt-1 ${stats.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${stats.totalProfit.toFixed(2)}
              </p>
            </div>
            <div className={`p-3 rounded-lg ${stats.totalProfit >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              <DollarSign className={`w-6 h-6 ${stats.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tỷ Lệ Thắng</p>
              <p className="text-2xl font-bold mt-1 text-blue-600">{stats.winRate.toFixed(1)}%</p>
            </div>
            <div className="p-3 rounded-lg bg-blue-100">
              {stats.winRate >= 50 ? (
                <TrendingUp className="w-6 h-6 text-blue-600" />
              ) : (
                <TrendingDown className="w-6 h-6 text-blue-600" />
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Bots Đang Chạy</p>
              <p className="text-2xl font-bold mt-1 text-gray-900">{stats.activeBots}</p>
            </div>
            <div className="p-3 rounded-lg bg-amber-100">
              <Bot className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tổng Lệnh</p>
              <p className="text-2xl font-bold mt-1 text-gray-900">{stats.totalTrades}</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-100">
              <Activity className="w-6 h-6 text-slate-600" />
            </div>
          </div>
        </div>
      </div>

      {mt5Accounts.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-amber-900 mb-1">Chưa kết nối tài khoản MT5</h3>
            <p className="text-sm text-amber-800 mb-3">
              Bạn cần kết nối tài khoản MT5 để có thể deploy và chạy bot tự động.
            </p>
            <Link
              to="/mt5-accounts"
              className="inline-flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition text-sm font-semibold"
            >
              Kết nối ngay
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Đường Cong Equity</h2>
          {equityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={equityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="equity" stroke="#2563eb" strokeWidth={2} dot={{ fill: '#2563eb' }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-300 flex items-center justify-center text-gray-500">
              Chưa có dữ liệu giao dịch
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Bots Của Tôi</h2>
          <div className="space-y-3">
            {bots.length > 0 ? (
              bots.slice(0, 5).map((bot) => (
                <Link
                  key={bot.id}
                  to={`/bots/${bot.id}`}
                  className="block p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">{bot.name}</h3>
                    {bot.status === 'active' ? (
                      <Play className="w-4 h-4 text-green-600" />
                    ) : (
                      <Pause className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">{bot.symbol}</span>
                    <span className={`font-semibold ${bot.total_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${bot.total_profit.toFixed(2)}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Bot className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Chưa có bot nào</p>
                <Link to="/bots/new" className="text-blue-600 text-sm hover:underline mt-1 inline-block">
                  Tạo bot đầu tiên
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Giao Dịch Gần Đây</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Symbol</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Loại</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Lot</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Giá Mở</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Giá Đóng</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Lợi Nhuận</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Trạng Thái</th>
              </tr>
            </thead>
            <tbody>
              {trades.slice(0, 10).map((trade) => (
                <tr key={trade.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">{trade.symbol}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold px-2 py-1 rounded ${
                      trade.type === 'buy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {trade.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-700">{trade.lot_size}</td>
                  <td className="py-3 px-4 text-sm text-gray-700">{trade.open_price.toFixed(5)}</td>
                  <td className="py-3 px-4 text-sm text-gray-700">
                    {trade.close_price ? trade.close_price.toFixed(5) : '-'}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-sm font-semibold ${
                      (trade.profit || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      ${(trade.profit || 0).toFixed(2)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold px-2 py-1 rounded ${
                      trade.status === 'open' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {trade.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                    </span>
                  </td>
                </tr>
              ))}
              {trades.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500">
                    Chưa có giao dịch nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
