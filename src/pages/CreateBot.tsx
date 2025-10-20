import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Zap, TrendingUp, Target, Brain, Sliders, DollarSign, AlertCircle, ArrowLeft, Sparkles, Lock } from 'lucide-react';
import { calculatePositionSize, type PositionSizeResult } from '../lib/moneyManagement';
import { canCreateMLBot, getMLBotLaunchMessage } from '../lib/featureFlagService';

const strategies = [
  {
    id: 'ema_crossover',
    name: 'EMA Crossover',
    icon: TrendingUp,
    description: 'Chiến lược giao cắt EMA 9/21 với bộ lọc RSI',
    difficulty: 'Dễ',
    defaultConfig: {
      ema_fast: 9,
      ema_slow: 21,
      rsi_period: 14,
      rsi_oversold: 30,
      rsi_overbought: 70
    }
  },
  {
    id: 'scalping',
    name: 'Scalping với ATR',
    icon: Zap,
    description: 'Scalping với SL/TP động dựa trên ATR',
    difficulty: 'Trung bình',
    defaultConfig: {
      atr_period: 14,
      atr_multiplier_sl: 1.5,
      atr_multiplier_tp: 3
    }
  },
  {
    id: 'mean_reversion',
    name: 'Mean Reversion',
    icon: Target,
    description: 'Trade dựa trên Bollinger Bands và RSI',
    difficulty: 'Trung bình',
    defaultConfig: {
      bb_period: 20,
      bb_deviation: 2,
      rsi_period: 14
    }
  },
  {
    id: 'ml_powered',
    name: 'ML-Powered',
    icon: Brain,
    description: 'Bot sử dụng Machine Learning để dự đoán',
    difficulty: 'Nâng cao',
    defaultConfig: {
      model_type: 'lstm',
      lookback_period: 60
    }
  },
  {
    id: 'custom',
    name: 'Custom Strategy',
    icon: Sliders,
    description: 'Tự tạo chiến lược riêng của bạn',
    difficulty: 'Nâng cao',
    defaultConfig: {}
  }
];

export function CreateBot() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isMLBot = searchParams.get('type') === 'ml';
  const [step, setStep] = useState(isMLBot ? 2 : 1);
  const [selectedStrategy, setSelectedStrategy] = useState(isMLBot ? 'ml_powered' : '');
  const [mlBotAllowed, setMLBotAllowed] = useState(true);
  const [mlBotMessage, setMLBotMessage] = useState('');
  const [userProfile, setUserProfile] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    symbol: 'EURUSD',
    timeframe: 'H1',
    lot_size: 0.01,
    risk_percent: 1,
    max_trades: 5,
    stop_loss_pips: 50,
    take_profit_pips: 100,
    trailing_stop_pips: 30,
    use_news_filter: true,
    auto_stop_enabled: true,
    auto_stop_consecutive_losses: 3,
    auto_stop_drawdown_percent: 10,
    position_sizing_method: 'risk_percent',
    use_dynamic_sizing: true,
    kelly_fraction: 0.25,
    max_position_size: 1.0,
    min_position_size: 0.01,
    consecutive_loss_reduction: 50
  });
  const [accountBalance, setAccountBalance] = useState(10000);
  const [riskCalculation, setRiskCalculation] = useState<PositionSizeResult | null>(null);

  const handleStrategySelect = async (strategyId: string) => {
    if (strategyId === 'ml_powered') {
      if (!user || !userProfile) return;

      const result = await canCreateMLBot(user.id, userProfile.subscription_tier);

      if (!result.allowed) {
        alert(result.reason);
        return;
      }
    }

    setSelectedStrategy(strategyId);
    setStep(2);
  };

  useEffect(() => {
    if (formData.stop_loss_pips && accountBalance) {
      const result = calculatePositionSize({
        accountBalance,
        riskPercent: formData.risk_percent,
        stopLossPips: formData.stop_loss_pips,
        symbol: formData.symbol
      });
      setRiskCalculation(result);
    }
  }, [formData.risk_percent, formData.stop_loss_pips, formData.symbol, accountBalance]);

  useEffect(() => {
    async function loadAccountBalance() {
      if (!user) return;
      const { data: accounts } = await supabase
        .from('mt5_accounts')
        .select('balance')
        .eq('user_id', user.id)
        .maybeSingle();
      if (accounts?.balance) {
        setAccountBalance(accounts.balance);
      }
    }
    loadAccountBalance();
  }, [user]);

  useEffect(() => {
    async function checkMLBotAccess() {
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('subscription_tier, is_beta_tester, role')
        .eq('id', user.id)
        .maybeSingle();

      if (profile) {
        setUserProfile(profile);

        const result = await canCreateMLBot(user.id, profile.subscription_tier);
        setMLBotAllowed(result.allowed);

        if (!result.allowed && result.reason) {
          setMLBotMessage(result.reason);
        }
      }
    }

    checkMLBotAccess();
  }, [user]);

  useEffect(() => {
    if (isMLBot && !mlBotAllowed && user) {
      alert(mlBotMessage || 'ML Bot hiện không khả dụng');
      navigate('/bots');
    }
  }, [isMLBot, mlBotAllowed, user, mlBotMessage, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    const strategy = strategies.find(s => s.id === selectedStrategy);

    const { data, error } = await supabase.from('bots').insert({
      user_id: user.id,
      name: formData.name,
      strategy_type: selectedStrategy as any,
      symbol: formData.symbol,
      timeframe: formData.timeframe,
      config_json: strategy?.defaultConfig || {},
      status: 'draft',
      bot_mode: selectedStrategy === 'ml_powered' ? 'training' : undefined,
      lot_size: formData.lot_size,
      risk_percent: formData.risk_percent,
      max_trades: formData.max_trades,
      stop_loss_pips: formData.stop_loss_pips,
      take_profit_pips: formData.take_profit_pips,
      trailing_stop_pips: formData.trailing_stop_pips,
      use_news_filter: formData.use_news_filter,
      auto_stop_enabled: formData.auto_stop_enabled,
      auto_stop_consecutive_losses: formData.auto_stop_consecutive_losses,
      auto_stop_drawdown_percent: formData.auto_stop_drawdown_percent,
      position_sizing_method: formData.position_sizing_method,
      use_dynamic_sizing: formData.use_dynamic_sizing,
      kelly_fraction: formData.kelly_fraction,
      max_position_size: formData.max_position_size,
      min_position_size: formData.min_position_size,
      consecutive_loss_reduction: formData.consecutive_loss_reduction
    }).select().single();

    if (!error && data) {
      if (selectedStrategy === 'ml_powered') {
        navigate(`/bots/${data.id}`);
      } else {
        navigate(`/bots/${data.id}`);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/bots')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {isMLBot ? (
              <span className="flex items-center gap-2">
                <Brain className="w-8 h-8 text-blue-600" />
                Tạo ML Bot Mới
              </span>
            ) : (
              'Tạo Bot Mới'
            )}
          </h1>
          <p className="text-gray-600 mt-1">
            {isMLBot ? 'Thiết lập bot trading với AI Machine Learning' : 'Thiết lập bot trading tự động của bạn'}
          </p>
        </div>
      </div>

      {step === 1 && !isMLBot && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Chọn Chiến Lược</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {strategies.map((strategy) => {
              const isMLStrategy = strategy.id === 'ml_powered';
              const isDisabled = isMLStrategy && !mlBotAllowed;

              return (
                <button
                  key={strategy.id}
                  onClick={() => !isDisabled && handleStrategySelect(strategy.id)}
                  disabled={isDisabled}
                  className={`text-left p-6 border-2 rounded-xl transition relative ${
                    isDisabled
                      ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-60'
                      : 'border-gray-200 hover:border-blue-500 hover:bg-blue-50'
                  }`}
                >
                  {isDisabled && (
                    <div className="absolute top-3 right-3 bg-amber-100 text-amber-700 px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Sắp Ra Mắt
                    </div>
                  )}
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg ${isDisabled ? 'bg-gray-200' : 'bg-blue-100'}`}>
                      <strategy.icon className={`w-6 h-6 ${isDisabled ? 'text-gray-400' : 'text-blue-600'}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900 mb-1">{strategy.name}</h3>
                      <p className="text-sm text-gray-600 mb-2">{strategy.description}</p>
                      <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                        {strategy.difficulty}
                      </span>
                      {isDisabled && (
                        <div className="mt-2 text-xs text-amber-600 font-medium">
                          {mlBotMessage}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 2 && isMLBot && (
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl shadow-sm border-2 border-blue-200 p-6">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-4 mb-6 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Sparkles className="w-6 h-6" />
              <h2 className="text-xl font-bold">Cấu Hình ML Bot</h2>
            </div>
            <p className="text-blue-100 text-sm">Bot sử dụng Machine Learning để phân tích thị trường và đưa ra quyết định giao dịch thông minh</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên Bot
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="ML Bot EURUSD LSTM"
                required
              />
            </div>

            <div className="bg-white rounded-xl p-6 border border-blue-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Brain className="w-5 h-5 text-blue-600" />
                ML Model Configuration
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Model Type
                  </label>
                  <select
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="lstm">LSTM - Long Short-Term Memory (Recommended)</option>
                    <option value="cnn_lstm">CNN-LSTM - Hybrid Deep Learning</option>
                    <option value="dqn">DQN - Deep Q-Network (Reinforcement Learning)</option>
                    <option value="ensemble">Ensemble - Multiple Models Combined</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">LSTM models excel at sequential pattern recognition in time-series data</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Confidence Threshold: 65%
                  </label>
                  <input
                    type="range"
                    min="50"
                    max="95"
                    defaultValue="65"
                    className="w-full"
                  />
                  <p className="text-xs text-gray-500 mt-1">Minimum prediction confidence required to execute trades</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Lookback Period (Candles)
                  </label>
                  <select
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="30">30 - Fast response</option>
                    <option value="60" selected>60 - Balanced (Recommended)</option>
                    <option value="100">100 - More historical context</option>
                    <option value="200">200 - Long-term patterns</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Number of past candles the AI analyzes for predictions</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <label className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900">Auto Learning</span>
                      <p className="text-xs text-gray-600">Continuously improve from results</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900">Pattern Detection</span>
                      <p className="text-xs text-gray-600">Recognize 61+ candlestick patterns</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Symbol
                </label>
                <select
                  value={formData.symbol}
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="EURUSD">EURUSD</option>
                  <option value="GBPUSD">GBPUSD</option>
                  <option value="USDJPY">USDJPY</option>
                  <option value="AUDUSD">AUDUSD</option>
                  <option value="USDCAD">USDCAD</option>
                  <option value="XAUUSD">XAUUSD (Gold)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Timeframe
                </label>
                <select
                  value={formData.timeframe}
                  onChange={(e) => setFormData({ ...formData, timeframe: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="M1">M1 (1 phút)</option>
                  <option value="M5">M5 (5 phút)</option>
                  <option value="M15">M15 (15 phút)</option>
                  <option value="M30">M30 (30 phút)</option>
                  <option value="H1">H1 (1 giờ)</option>
                  <option value="H4">H4 (4 giờ)</option>
                  <option value="D1">D1 (1 ngày)</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Risk Management</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Risk % per trade
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.risk_percent}
                    onChange={(e) => setFormData({ ...formData, risk_percent: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max trades simultaneously
                  </label>
                  <input
                    type="number"
                    value={formData.max_trades}
                    onChange={(e) => setFormData({ ...formData, max_trades: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Stop Loss (pips)
                  </label>
                  <input
                    type="number"
                    value={formData.stop_loss_pips}
                    onChange={(e) => setFormData({ ...formData, stop_loss_pips: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Take Profit (pips)
                  </label>
                  <input
                    type="number"
                    value={formData.take_profit_pips}
                    onChange={(e) => setFormData({ ...formData, take_profit_pips: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => navigate('/bots')}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition font-semibold flex items-center justify-center gap-2"
              >
                <Brain className="w-5 h-5" />
                Tạo ML Bot
              </button>
            </div>
          </form>
        </div>
      )}

      {step === 2 && !isMLBot && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Cấu Hình Bot</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên Bot
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Bot EMA Crossover EURUSD"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Symbol
                </label>
                <select
                  value={formData.symbol}
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="EURUSD">EURUSD</option>
                  <option value="GBPUSD">GBPUSD</option>
                  <option value="USDJPY">USDJPY</option>
                  <option value="AUDUSD">AUDUSD</option>
                  <option value="USDCAD">USDCAD</option>
                  <option value="XAUUSD">XAUUSD (Gold)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Timeframe
                </label>
                <select
                  value={formData.timeframe}
                  onChange={(e) => setFormData({ ...formData, timeframe: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="M1">M1 (1 phút)</option>
                  <option value="M5">M5 (5 phút)</option>
                  <option value="M15">M15 (15 phút)</option>
                  <option value="M30">M30 (30 phút)</option>
                  <option value="H1">H1 (1 giờ)</option>
                  <option value="H4">H4 (4 giờ)</option>
                  <option value="D1">D1 (1 ngày)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Lot Size
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.lot_size}
                  onChange={(e) => setFormData({ ...formData, lot_size: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Risk % mỗi lệnh
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.risk_percent}
                  onChange={(e) => setFormData({ ...formData, risk_percent: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max lệnh cùng lúc
                </label>
                <input
                  type="number"
                  value={formData.max_trades}
                  onChange={(e) => setFormData({ ...formData, max_trades: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Stop Loss (pips)
                </label>
                <input
                  type="number"
                  value={formData.stop_loss_pips}
                  onChange={(e) => setFormData({ ...formData, stop_loss_pips: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Take Profit (pips)
                </label>
                <input
                  type="number"
                  value={formData.take_profit_pips}
                  onChange={(e) => setFormData({ ...formData, take_profit_pips: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Trailing Stop (pips)
                </label>
                <input
                  type="number"
                  value={formData.trailing_stop_pips}
                  onChange={(e) => setFormData({ ...formData, trailing_stop_pips: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {riskCalculation && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-blue-500 rounded-lg">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Risk Calculator</h3>
                    <p className="text-sm text-gray-600">Tính toán tự động dựa trên vốn của bạn</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Lot Đề Xuất</p>
                    <p className="text-xl font-bold text-blue-600">{riskCalculation.recommendedLotSize}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Số Tiền Risk</p>
                    <p className="text-xl font-bold text-orange-600">${riskCalculation.riskAmount}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Max Loss</p>
                    <p className="text-xl font-bold text-red-600">${riskCalculation.maxLossAmount.toFixed(2)}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Margin Cần</p>
                    <p className="text-xl font-bold text-green-600">${riskCalculation.marginRequired.toFixed(2)}</p>
                  </div>
                </div>

                {riskCalculation.warnings.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {riskCalculation.warnings.map((warning, idx) => (
                      <div key={idx} className="flex items-start gap-2 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                        <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-yellow-800">{warning}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Quản Lý Vốn Nâng Cao</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phương Pháp Tính Lot
                  </label>
                  <select
                    value={formData.position_sizing_method}
                    onChange={(e) => setFormData({ ...formData, position_sizing_method: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="fixed">Fixed - Lot cố định</option>
                    <option value="risk_percent">Risk Percent - % Risk mỗi lệnh (Đề xuất)</option>
                    <option value="kelly">Kelly Criterion - Tối ưu toán học</option>
                    <option value="martingale">Martingale - Nhân đôi sau thua (Rủi ro cao!)</option>
                    <option value="anti_martingale">Anti-Martingale - Giảm sau thua</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.position_sizing_method === 'risk_percent' && 'Lot tự động dựa trên % risk và SL pips'}
                    {formData.position_sizing_method === 'kelly' && 'Tính lot tối ưu dựa trên win rate và risk/reward'}
                    {formData.position_sizing_method === 'fixed' && 'Luôn trade lot size cố định'}
                    {formData.position_sizing_method === 'martingale' && 'Nhân đôi lot sau mỗi lệnh thua - CỰC KỲ RỦI RO!'}
                    {formData.position_sizing_method === 'anti_martingale' && 'Giảm lot sau thua, tăng lot sau thắng'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Lot Tối Thiểu
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.min_position_size}
                      onChange={(e) => setFormData({ ...formData, min_position_size: parseFloat(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Lot Tối Đa
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.max_position_size}
                      onChange={(e) => setFormData({ ...formData, max_position_size: parseFloat(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Giảm Lot Sau Thua Liên Tiếp (%)
                  </label>
                  <input
                    type="number"
                    value={formData.consecutive_loss_reduction}
                    onChange={(e) => setFormData({ ...formData, consecutive_loss_reduction: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Ví dụ: 50% = giảm lot xuống một nửa sau mỗi lệnh thua liên tiếp
                  </p>
                </div>

                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={formData.use_dynamic_sizing}
                    onChange={(e) => setFormData({ ...formData, use_dynamic_sizing: e.target.checked })}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900">Bật Dynamic Position Sizing</span>
                    <p className="text-xs text-gray-600">Tự động điều chỉnh lot dựa trên balance thay đổi</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={formData.use_news_filter}
                  onChange={(e) => setFormData({ ...formData, use_news_filter: e.target.checked })}
                  className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">
                  Bật bộ lọc tin tức (không trade khi có tin quan trọng)
                </span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={formData.auto_stop_enabled}
                  onChange={(e) => setFormData({ ...formData, auto_stop_enabled: e.target.checked })}
                  className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">
                  Tự động dừng khi thua liên tiếp hoặc drawdown quá lớn
                </span>
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-semibold"
              >
                Quay lại
              </button>
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
              >
                Tạo Bot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
