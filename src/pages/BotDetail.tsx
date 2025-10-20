import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { generateMQL5Code } from '../lib/mql5Generator';
import { Download, Play, Pause, ArrowLeft, Code } from 'lucide-react';
import type { Database } from '../lib/database.types';
import { MLBotDetail } from './MLBotDetail';

type Bot = Database['public']['Tables']['bots']['Row'];

export function BotDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bot, setBot] = useState<Bot | null>(null);
  const [mql5Code, setMql5Code] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBot();
  }, [id, user]);

  const loadBot = async () => {
    if (!id || !user) return;

    const { data } = await supabase
      .from('bots')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (data) {
      setBot(data);

      let code = data.mql5_code;
      if (!code) {
        code = generateMQL5Code(data);
        await supabase
          .from('bots')
          .update({ mql5_code: code })
          .eq('id', id);
      }
      setMql5Code(code);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!bot) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Bot không tồn tại</p>
      </div>
    );
  }

  if (bot.strategy_type === 'ml_powered') {
    return <MLBotDetail />;
  }

  const handleDownload = () => {
    if (!bot || !mql5Code) return;

    const blob = new Blob([mql5Code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bot.name.replace(/\s+/g, '_')}.mq5`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleToggleStatus = async () => {
    if (!bot) return;

    const newStatus = bot.status === 'active' ? 'paused' : 'active';

    await supabase
      .from('bots')
      .update({ status: newStatus })
      .eq('id', bot.id);

    setBot({ ...bot, status: newStatus });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/bots')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900">{bot.name}</h1>
          <p className="text-gray-600 mt-1">{bot.symbol} • {bot.timeframe}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleToggleStatus}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition ${
              bot.status === 'active'
                ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                : 'bg-green-100 text-green-700 hover:bg-green-200'
            }`}
          >
            {bot.status === 'active' ? (
              <>
                <Pause className="w-5 h-5" />
                Tạm dừng
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                Chạy Bot
              </>
            )}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
          >
            <Download className="w-5 h-5" />
            Tải MQL5
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-1">Tổng Lệnh</h3>
          <p className="text-2xl font-bold text-gray-900">{bot.total_trades}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-1">Tỷ Lệ Thắng</h3>
          <p className="text-2xl font-bold text-gray-900">
            {bot.total_trades > 0
              ? ((bot.winning_trades / bot.total_trades) * 100).toFixed(1)
              : 0}%
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-1">Lợi Nhuận</h3>
          <p className={`text-2xl font-bold ${bot.total_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            ${bot.total_profit.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Cấu Hình Bot</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Chiến lược</p>
            <p className="font-semibold text-gray-900">{bot.strategy_type}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Symbol</p>
            <p className="font-semibold text-gray-900">{bot.symbol}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Timeframe</p>
            <p className="font-semibold text-gray-900">{bot.timeframe}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Lot Size</p>
            <p className="font-semibold text-gray-900">{bot.lot_size}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Stop Loss</p>
            <p className="font-semibold text-gray-900">{bot.stop_loss_pips} pips</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Take Profit</p>
            <p className="font-semibold text-gray-900">{bot.take_profit_pips} pips</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Max Trades</p>
            <p className="font-semibold text-gray-900">{bot.max_trades}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Risk %</p>
            <p className="font-semibold text-gray-900">{bot.risk_percent}%</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-4">
          <Code className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-900">Mã MQL5</h2>
        </div>
        <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
          <pre className="text-sm text-gray-100 font-mono whitespace-pre">
            {mql5Code}
          </pre>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-semibold text-blue-900 mb-2">Hướng dẫn cài đặt</h3>
        <ol className="space-y-2 text-sm text-blue-800 list-decimal list-inside">
          <li>Nhấn nút "Tải MQL5" để tải file bot</li>
          <li>Mở MT5, vào File → Open Data Folder</li>
          <li>Copy file .mq5 vào thư mục MQL5/Experts</li>
          <li>Khởi động lại MT5</li>
          <li>Kéo thả bot từ Navigator vào chart</li>
          <li>Bật "Auto Trading" trên toolbar</li>
          <li>Bot sẽ tự động trade theo cấu hình</li>
        </ol>
      </div>
    </div>
  );
}
