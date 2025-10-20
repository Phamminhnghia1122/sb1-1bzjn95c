import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  ArrowLeft,
  Brain,
  Play,
  Pause,
  Download,
  Sparkles,
  TrendingUp,
  AlertCircle,
  Clock,
  Zap,
  BarChart3,
} from 'lucide-react';
import type { Database } from '../lib/database.types';
import { getMLBotLicense, getLicenseStatusInfo, switchBotMode, getTrialTimeRemaining } from '../lib/mlBotLicenseService';
import { MLPredictionPanel } from '../components/MLPredictionPanel';
import { PatternDetectionFeed } from '../components/PatternDetectionFeed';
import { MLPerformanceChart } from '../components/MLPerformanceChart';
import { PaymentModal } from '../components/PaymentModal';
import { LiveTradingActivationModal } from '../components/LiveTradingActivationModal';
import { generateMQL5Code } from '../lib/mql5Generator';

type Bot = Database['public']['Tables']['bots']['Row'];

export function MLBotDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bot, setBot] = useState<Bot | null>(null);
  const [license, setLicense] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showActivationModal, setShowActivationModal] = useState(false);
  const [mql5Code, setMql5Code] = useState('');
  const [trialInfo, setTrialInfo] = useState<any>(null);

  useEffect(() => {
    loadBotAndLicense();
  }, [id, user]);

  const loadBotAndLicense = async () => {
    if (!id || !user) return;

    const { data: botData } = await supabase
      .from('bots')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (botData) {
      setBot(botData);

      let code = botData.mql5_code;
      if (!code) {
        code = generateMQL5Code(botData);
        await supabase
          .from('bots')
          .update({ mql5_code: code })
          .eq('id', id);
      }
      setMql5Code(code);

      const licenseData = await getMLBotLicense(id);
      setLicense(licenseData);

      const trialData = await getTrialTimeRemaining(id);
      setTrialInfo(trialData);

      if (licenseData?.payment_required && botData.bot_mode === 'live_trading') {
        setShowPaymentModal(true);
      }
    }

    setLoading(false);
  };

  const handleToggleStatus = async () => {
    if (!bot) return;

    const botMode = bot.bot_mode || 'training';
    const licenseInfo = getLicenseStatusInfo(license, botMode);

    if (botMode === 'live_trading' && !licenseInfo.canTrade && bot.status !== 'active') {
      setShowPaymentModal(true);
      return;
    }

    const newStatus = bot.status === 'active' ? 'paused' : 'active';

    await supabase.from('bots').update({ status: newStatus }).eq('id', bot.id);

    setBot({ ...bot, status: newStatus });
  };

  const handleModeChange = async (newMode: 'training' | 'testing' | 'live_trading') => {
    if (!bot) return;

    if (newMode === 'live_trading') {
      setShowActivationModal(true);
      return;
    }

    const success = await switchBotMode(bot.id, newMode);
    if (success) {
      setBot({ ...bot, bot_mode: newMode });
      await loadBotAndLicense();
    }
  };

  const handleConfirmLiveTrading = async () => {
    if (!bot) return;

    const success = await switchBotMode(bot.id, 'live_trading');
    if (success) {
      setBot({ ...bot, bot_mode: 'live_trading' });
      setShowActivationModal(false);
      await loadBotAndLicense();
      alert('Live trading activated! Your 3-day trial has started.');
    } else {
      alert('Failed to activate live trading. Please try again.');
    }
  };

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

  const botMode = bot.bot_mode || 'training';
  const licenseInfo = getLicenseStatusInfo(license, botMode);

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
          <div className="flex items-center gap-3">
            <Brain className="w-8 h-8 text-blue-600 animate-pulse" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{bot.name}</h1>
              <p className="text-gray-600 mt-1">{bot.symbol} • {bot.timeframe}</p>
            </div>
          </div>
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

      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-6 h-6" />
              <span className="text-xl font-bold">ML-Powered AI Trading Bot</span>
            </div>
            <p className="text-blue-100">
              Advanced machine learning models for intelligent trading decisions
            </p>
          </div>
          <div className="text-right">
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold ${
                licenseInfo.statusColor === 'green'
                  ? 'bg-green-500'
                  : licenseInfo.statusColor === 'blue'
                  ? 'bg-blue-500'
                  : licenseInfo.statusColor === 'amber'
                  ? 'bg-amber-500'
                  : 'bg-gray-500'
              }`}
            >
              {licenseInfo.statusText}
            </div>
            {licenseInfo.trialProgress && (
              <div className="mt-2 text-sm text-blue-100">
                Winning trades: {licenseInfo.trialProgress}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Bot Mode</h3>
            <p className="text-sm text-gray-600">Choose how you want to use this ML bot</p>
          </div>
          {trialInfo?.has_trial && trialInfo?.expired === false && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
              <div className="text-xs text-blue-600 font-medium">Trial Time Remaining</div>
              <div className="text-lg font-bold text-blue-900">
                {Math.floor(trialInfo.days_remaining)}d {Math.floor(trialInfo.hours_remaining % 24)}h
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => handleModeChange('training')}
            className={`p-4 rounded-xl border-2 transition text-left ${
              botMode === 'training'
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Brain className="w-6 h-6 text-blue-600" />
              {botMode === 'training' && (
                <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
              )}
            </div>
            <h4 className="font-bold text-gray-900 mb-1">Training</h4>
            <p className="text-sm text-gray-600">Train models unlimited - Free forever</p>
          </button>

          <button
            onClick={() => handleModeChange('testing')}
            className={`p-4 rounded-xl border-2 transition text-left ${
              botMode === 'testing'
                ? 'border-green-500 bg-green-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <BarChart3 className="w-6 h-6 text-green-600" />
              {botMode === 'testing' && (
                <div className="w-3 h-3 bg-green-600 rounded-full"></div>
              )}
            </div>
            <h4 className="font-bold text-gray-900 mb-1">Testing</h4>
            <p className="text-sm text-gray-600">Backtest strategies - Free forever</p>
          </button>

          <button
            onClick={() => handleModeChange('live_trading')}
            className={`p-4 rounded-xl border-2 transition text-left ${
              botMode === 'live_trading'
                ? 'border-purple-500 bg-purple-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Zap className="w-6 h-6 text-purple-600" />
              {botMode === 'live_trading' && (
                <div className="w-3 h-3 bg-purple-600 rounded-full"></div>
              )}
            </div>
            <h4 className="font-bold text-gray-900 mb-1">Live Trading</h4>
            <p className="text-sm text-gray-600">Real trading - 3-day trial</p>
          </button>
        </div>

        {botMode === 'training' || botMode === 'testing' ? (
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900">
              <strong>Free Mode:</strong> You can train and test ML models unlimited without any cost. Switch to Live Trading when you're ready for real trades.
            </p>
          </div>
        ) : null}
      </div>

      {license?.payment_required && botMode === 'live_trading' && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="font-bold text-amber-900 text-lg mb-2">
                Trial Expired - Upgrade Required
              </h3>
              <p className="text-amber-800 mb-4">
                Your 3-day trial for live trading has ended. Upgrade to continue unlimited AI-powered trading, or switch back to training/testing mode for free.
              </p>
              <button
                onClick={() => setShowPaymentModal(true)}
                className="bg-amber-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-amber-700 transition"
              >
                View Pricing Plans
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-gray-600" />
            <h3 className="text-sm font-medium text-gray-600">Tổng Lệnh</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900">{bot.total_trades}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-5 h-5 text-gray-600" />
            <h3 className="text-sm font-medium text-gray-600">Tỷ Lệ Thắng</h3>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {bot.total_trades > 0
              ? ((bot.winning_trades / bot.total_trades) * 100).toFixed(1)
              : 0}
            %
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-5 h-5 text-gray-600" />
            <h3 className="text-sm font-medium text-gray-600">Lợi Nhuận</h3>
          </div>
          <p
            className={`text-2xl font-bold ${
              bot.total_profit >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            ${bot.total_profit.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-5 h-5 text-gray-600" />
            <h3 className="text-sm font-medium text-gray-600">AI Accuracy</h3>
          </div>
          <p className="text-2xl font-bold text-blue-600">76.5%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MLPredictionPanel botId={bot.id} symbol={bot.symbol} />
        <PatternDetectionFeed botId={bot.id} />
      </div>

      <MLPerformanceChart botId={bot.id} />

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">ML Model Configuration</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-600">Active Model</p>
            <p className="font-semibold text-gray-900">LSTM v2.1</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Features</p>
            <p className="font-semibold text-gray-900">22 indicators</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Training Data</p>
            <p className="font-semibold text-gray-900">1,245 experiences</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Confidence Threshold</p>
            <p className="font-semibold text-gray-900">65%</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">News Filter</p>
            <p className="font-semibold text-gray-900">
              {bot.use_news_filter ? 'Enabled' : 'Disabled'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Auto Learning</p>
            <p className="font-semibold text-green-600">Active</p>
          </div>
        </div>
      </div>

      <LiveTradingActivationModal
        isOpen={showActivationModal}
        onClose={() => setShowActivationModal(false)}
        onConfirm={handleConfirmLiveTrading}
        botName={bot.name}
      />

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        licenseId={license?.id || ''}
        botId={bot.id}
        botName={bot.name}
        winningTradeProfit={undefined}
      />
    </div>
  );
}
