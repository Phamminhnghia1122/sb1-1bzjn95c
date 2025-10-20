import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Brain,
  Play,
  Pause,
  CheckCircle,
  XCircle,
  Download,
  Upload,
  Trash2,
  TrendingUp,
  BarChart3,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  fetchHistoricalData,
  saveHistoricalData,
  getAvailableHistoricalData,
  validateDataQuality,
  type DataFetchProgress,
} from '../lib/metaApiDataService';
import { checkModelQuality, getMLSystemReadiness } from '../lib/mlQualityChecker';

export function AdminMLTraining() {
  const [activeTab, setActiveTab] = useState<'train' | 'models' | 'data' | 'readiness'>('readiness');
  const [models, setModels] = useState<any[]>([]);
  const [trainingSessions, setTrainingSessions] = useState<any[]>([]);
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [systemReadiness, setSystemReadiness] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const [trainingForm, setTrainingForm] = useState({
    model_name: '',
    model_type: 'lstm',
    symbols: ['EURUSD'],
    timeframes: ['H1'],
    start_date: '2020-01-01',
    end_date: '2024-12-31',
    epochs: 100,
    batch_size: 32,
    learning_rate: 0.001,
  });

  const [dataFetchForm, setDataFetchForm] = useState({
    account_id: '',
    symbol: 'EURUSD',
    timeframe: 'H1',
    start_date: '2020-01-01',
    end_date: '2024-12-31',
  });

  const [fetchProgress, setFetchProgress] = useState<DataFetchProgress | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);

    const [modelsData, sessionsData, historicalDataSummary, readiness] = await Promise.all([
      supabase.from('ml_models').select('*').order('created_at', { ascending: false }),
      supabase
        .from('ml_training_sessions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10),
      getAvailableHistoricalData(),
      getMLSystemReadiness(),
    ]);

    if (modelsData.data) setModels(modelsData.data);
    if (sessionsData.data) setTrainingSessions(sessionsData.data);
    if (historicalDataSummary) setHistoricalData(historicalDataSummary);
    if (readiness) setSystemReadiness(readiness);

    setLoading(false);
  }

  async function handleFetchData() {
    if (!dataFetchForm.account_id) {
      alert('Vui lòng nhập Account ID của MetaApi');
      return;
    }

    setLoading(true);
    setFetchProgress({ total: 0, current: 0, percentage: 0, status: 'Bắt đầu...' });

    try {
      const candles = await fetchHistoricalData(
        dataFetchForm.account_id,
        dataFetchForm.symbol,
        dataFetchForm.timeframe,
        new Date(dataFetchForm.start_date),
        new Date(dataFetchForm.end_date),
        setFetchProgress
      );

      const quality = validateDataQuality(candles);

      if (!quality.valid) {
        const proceed = window.confirm(
          `Dữ liệu có vấn đề:\n${quality.issues.join('\n')}\n\nVẫn muốn lưu?`
        );
        if (!proceed) {
          setLoading(false);
          setFetchProgress(null);
          return;
        }
      }

      await saveHistoricalData(candles);

      alert(`Đã lưu ${candles.length} nến thành công!`);
      await loadData();
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Lỗi khi tải dữ liệu: ' + (error as Error).message);
    } finally {
      setLoading(false);
      setFetchProgress(null);
    }
  }

  async function handleStartTraining() {
    if (!trainingForm.model_name) {
      alert('Vui lòng nhập tên model');
      return;
    }

    setLoading(true);

    try {
      const { data: model, error: modelError } = await supabase
        .from('ml_models')
        .insert({
          model_name: trainingForm.model_name,
          model_type: trainingForm.model_type,
          version: 'v1.0',
          status: 'training',
          training_data_period_start: trainingForm.start_date,
          training_data_period_end: trainingForm.end_date,
        })
        .select()
        .single();

      if (modelError || !model) {
        throw modelError;
      }

      const { error: sessionError } = await supabase.from('ml_training_sessions').insert({
        model_id: model.id,
        start_date: trainingForm.start_date,
        end_date: trainingForm.end_date,
        epochs: trainingForm.epochs,
        batch_size: trainingForm.batch_size,
        learning_rate: trainingForm.learning_rate,
        status: 'pending',
      });

      if (sessionError) {
        throw sessionError;
      }

      alert(
        'Training job đã được tạo! Trong production, job này sẽ chạy background với Python service.'
      );
      await loadData();
    } catch (error) {
      console.error('Error starting training:', error);
      alert('Lỗi khi tạo training job: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleProduction(modelId: string, currentStatus: boolean) {
    const { error } = await supabase
      .from('ml_models')
      .update({
        is_production: !currentStatus,
        status: !currentStatus ? 'production' : 'testing',
      })
      .eq('id', modelId);

    if (!error) {
      await loadData();
    }
  }

  async function handleCheckQuality(modelId: string) {
    const result = await checkModelQuality(modelId);
    if (result) {
      alert(
        `Quality Score: ${result.qualityScore.toFixed(1)}%\n` +
          `Meets Threshold: ${result.meetsThreshold ? 'Có' : 'Không'}\n` +
          `Win Rate: ${result.checks.winRate.passed ? '✓' : '✗'} ${result.checks.winRate.value}%\n` +
          `Sharpe Ratio: ${result.checks.sharpeRatio.passed ? '✓' : '✗'} ${result.checks.sharpeRatio.value}\n` +
          `Max Drawdown: ${result.checks.maxDrawdown.passed ? '✓' : '✗'} ${result.checks.maxDrawdown.value}%\n` +
          `Profit Factor: ${result.checks.profitFactor.passed ? '✓' : '✗'} ${result.checks.profitFactor.value}`
      );
      await loadData();
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'readiness', label: 'Readiness', icon: Sparkles },
              { id: 'train', label: 'Training', icon: Brain },
              { id: 'models', label: 'Models', icon: BarChart3 },
              { id: 'data', label: 'Data', icon: Download },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'readiness' && systemReadiness && (
            <div className="space-y-6">
              <div className="text-center">
                <div
                  className={`inline-flex items-center justify-center w-32 h-32 rounded-full mb-4 ${
                    systemReadiness.ready
                      ? 'bg-green-100'
                      : systemReadiness.readinessScore >= 60
                      ? 'bg-amber-100'
                      : 'bg-red-100'
                  }`}
                >
                  <div className="text-center">
                    <div
                      className={`text-4xl font-bold ${
                        systemReadiness.ready
                          ? 'text-green-600'
                          : systemReadiness.readinessScore >= 60
                          ? 'text-amber-600'
                          : 'text-red-600'
                      }`}
                    >
                      {systemReadiness.readinessScore}%
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Readiness</div>
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">ML System Status</h2>
                <p
                  className={`text-lg ${
                    systemReadiness.ready
                      ? 'text-green-600'
                      : systemReadiness.readinessScore >= 60
                      ? 'text-amber-600'
                      : 'text-red-600'
                  }`}
                >
                  {systemReadiness.ready
                    ? 'Ready for Launch!'
                    : 'Not Ready - Needs Improvement'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-gray-600 mb-1">Production Models</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {systemReadiness.productionModels}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-gray-600 mb-1">Passing Threshold</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {systemReadiness.modelsPassingThreshold}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-gray-600 mb-1">Best Win Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {systemReadiness.bestModel?.win_rate?.toFixed(1) || 0}%
                  </p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Recommendations
                </h3>
                <ul className="space-y-1 text-sm text-blue-700">
                  {systemReadiness.recommendations.map((rec: string, idx: number) => (
                    <li key={idx}>• {rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'train' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Start New Training</h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Model Name
                  </label>
                  <input
                    type="text"
                    value={trainingForm.model_name}
                    onChange={(e) => setTrainingForm({ ...trainingForm, model_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="EURUSD LSTM v1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Model Type
                  </label>
                  <select
                    value={trainingForm.model_type}
                    onChange={(e) => setTrainingForm({ ...trainingForm, model_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="lstm">LSTM</option>
                    <option value="cnn_lstm">CNN-LSTM</option>
                    <option value="dqn">DQN (Reinforcement)</option>
                    <option value="ensemble">Ensemble</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={trainingForm.start_date}
                    onChange={(e) => setTrainingForm({ ...trainingForm, start_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                  <input
                    type="date"
                    value={trainingForm.end_date}
                    onChange={(e) => setTrainingForm({ ...trainingForm, end_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Epochs</label>
                  <input
                    type="number"
                    value={trainingForm.epochs}
                    onChange={(e) =>
                      setTrainingForm({ ...trainingForm, epochs: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Batch Size
                  </label>
                  <input
                    type="number"
                    value={trainingForm.batch_size}
                    onChange={(e) =>
                      setTrainingForm({ ...trainingForm, batch_size: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <button
                onClick={handleStartTraining}
                disabled={loading}
                className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" />
                {loading ? 'Creating...' : 'Start Training'}
              </button>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-700">
                <AlertCircle className="w-5 h-5 inline mr-2" />
                Note: Training requires Python backend service. This creates the job which will be
                processed by the ML training service.
              </div>
            </div>
          )}

          {activeTab === 'models' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">All Models</h3>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Win Rate
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Quality
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {models.map((model) => (
                      <tr key={model.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{model.model_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{model.model_type}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                              model.status === 'production'
                                ? 'bg-green-100 text-green-700'
                                : model.status === 'training'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {model.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {model.win_rate?.toFixed(1) || 0}%
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  model.quality_score >= 85
                                    ? 'bg-green-500'
                                    : model.quality_score >= 60
                                    ? 'bg-amber-500'
                                    : 'bg-red-500'
                                }`}
                                style={{ width: `${model.quality_score || 0}%` }}
                              ></div>
                            </div>
                            <span className="text-xs text-gray-600">
                              {model.quality_score?.toFixed(0) || 0}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleCheckQuality(model.id)}
                              className="text-blue-600 hover:text-blue-700 text-sm"
                              title="Check Quality"
                            >
                              Check
                            </button>
                            <button
                              onClick={() => handleToggleProduction(model.id, model.is_production)}
                              className={`text-sm ${
                                model.is_production ? 'text-amber-600' : 'text-green-600'
                              } hover:underline`}
                            >
                              {model.is_production ? 'Unpublish' : 'Set Production'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Fetch Historical Data</h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    MetaApi Account ID
                  </label>
                  <input
                    type="text"
                    value={dataFetchForm.account_id}
                    onChange={(e) => setDataFetchForm({ ...dataFetchForm, account_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="xxx-xxx-xxx"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Symbol</label>
                  <select
                    value={dataFetchForm.symbol}
                    onChange={(e) => setDataFetchForm({ ...dataFetchForm, symbol: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="EURUSD">EURUSD</option>
                    <option value="GBPUSD">GBPUSD</option>
                    <option value="USDJPY">USDJPY</option>
                    <option value="XAUUSD">XAUUSD</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Timeframe</label>
                  <select
                    value={dataFetchForm.timeframe}
                    onChange={(e) =>
                      setDataFetchForm({ ...dataFetchForm, timeframe: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="M15">M15</option>
                    <option value="H1">H1</option>
                    <option value="H4">H4</option>
                    <option value="D1">D1</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={dataFetchForm.start_date}
                    onChange={(e) =>
                      setDataFetchForm({ ...dataFetchForm, start_date: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                  <input
                    type="date"
                    value={dataFetchForm.end_date}
                    onChange={(e) => setDataFetchForm({ ...dataFetchForm, end_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              {fetchProgress && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-blue-700">{fetchProgress.status}</span>
                    <span className="text-sm font-medium text-blue-900">
                      {fetchProgress.percentage}%
                    </span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${fetchProgress.percentage}%` }}
                    ></div>
                  </div>
                </div>
              )}

              <button
                onClick={handleFetchData}
                disabled={loading}
                className="w-full py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" />
                {loading ? 'Fetching...' : 'Fetch Data from MetaApi'}
              </button>

              <div className="mt-6">
                <h4 className="font-medium text-gray-900 mb-4">Available Data</h4>
                <div className="space-y-2">
                  {historicalData.map((data, idx) => (
                    <div key={idx} className="bg-gray-50 rounded-lg p-3 flex justify-between items-center">
                      <div>
                        <span className="font-medium text-gray-900">
                          {data.symbol} - {data.timeframe}
                        </span>
                        <span className="text-sm text-gray-600 ml-4">
                          {data.start_date} to {data.end_date}
                        </span>
                        <span className="text-sm text-gray-500 ml-4">({data.count} candles)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
