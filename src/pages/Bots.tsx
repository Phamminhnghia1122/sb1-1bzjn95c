import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';
import { Bot, Plus, Play, Pause, Trash2, Edit, TrendingUp, TrendingDown, Brain, Sparkles } from 'lucide-react';

export function Bots() {
  const { user } = useAuth();
  const { bots, setBots, deleteBot } = useStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBots();
  }, [user]);

  const loadBots = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('bots')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) setBots(data);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa bot này?')) return;

    const { error } = await supabase.from('bots').delete().eq('id', id);

    if (!error) {
      deleteBot(id);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active';

    const { error } = await supabase
      .from('bots')
      .update({ status: newStatus })
      .eq('id', id);

    if (!error) {
      loadBots();
    }
  };

  const strategyLabels: Record<string, string> = {
    ema_crossover: 'EMA Crossover',
    multi_timeframe: 'Multi-Timeframe',
    scalping: 'Scalping',
    mean_reversion: 'Mean Reversion',
    ml_powered: 'ML-Powered',
    custom: 'Custom'
  };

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
          <h1 className="text-3xl font-bold text-gray-900">Bots Trading</h1>
          <p className="text-gray-600 mt-1">Quản lý các bot tự động của bạn</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/bots/new"
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
          >
            <Plus className="w-5 h-5" />
            Tạo Bot Mới
          </Link>
          <Link
            to="/bots/new?type=ml"
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition font-semibold"
          >
            <Bot className="w-5 h-5" />
            Tạo ML Bot
          </Link>
        </div>
      </div>

      {bots.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Bot className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Chưa có bot nào</h3>
          <p className="text-gray-600 mb-6">
            Bắt đầu tạo bot trading tự động đầu tiên của bạn
          </p>
          <Link
            to="/bots/new"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
          >
            <Plus className="w-5 h-5" />
            Tạo Bot Đầu Tiên
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bots.map((bot) => (
            <div
              key={bot.id}
              className={`rounded-xl shadow-sm border p-6 hover:shadow-md transition ${
                bot.strategy_type === 'ml_powered'
                  ? 'bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200'
                  : 'bg-white border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-2">
                  {bot.strategy_type === 'ml_powered' && (
                    <Brain className="w-5 h-5 text-blue-600 animate-pulse flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{bot.name}</h3>
                    <p className="text-sm text-gray-600 flex items-center gap-1">
                      {bot.strategy_type === 'ml_powered' && <Sparkles className="w-3 h-3" />}
                      {strategyLabels[bot.strategy_type]}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    bot.status === 'active'
                      ? 'bg-green-100 text-green-700'
                      : bot.status === 'paused'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {bot.status === 'active' ? 'Đang chạy' : bot.status === 'paused' ? 'Tạm dừng' : 'Dừng'}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Symbol:</span>
                  <span className="font-semibold text-gray-900">{bot.symbol}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Timeframe:</span>
                  <span className="font-semibold text-gray-900">{bot.timeframe}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Tổng lệnh:</span>
                  <span className="font-semibold text-gray-900">{bot.total_trades}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Win Rate:</span>
                  <span className="font-semibold text-gray-900">
                    {bot.total_trades > 0
                      ? ((bot.winning_trades / bot.total_trades) * 100).toFixed(1)
                      : 0}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                {bot.total_profit >= 0 ? (
                  <TrendingUp className="w-5 h-5 text-green-600" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-red-600" />
                )}
                <span
                  className={`text-xl font-bold ${
                    bot.total_profit >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  ${bot.total_profit.toFixed(2)}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleToggleStatus(bot.id, bot.status)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${
                    bot.status === 'active'
                      ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {bot.status === 'active' ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Tạm dừng
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Chạy
                    </>
                  )}
                </button>
                <Link
                  to={`/bots/${bot.id}`}
                  className="flex items-center justify-center px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition"
                >
                  <Edit className="w-4 h-4" />
                </Link>
                <button
                  onClick={() => handleDelete(bot.id)}
                  className="flex items-center justify-center px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
