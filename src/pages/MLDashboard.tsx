import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import {
  Brain,
  Zap,
  TrendingUp,
  Database,
  Play,
  Download,
  Upload,
  Activity,
  Target,
  AlertCircle,
  CheckCircle,
  Clock,
  BarChart3,
  Sparkles,
  ArrowLeft
} from 'lucide-react';

interface MLModel {
  id: string;
  model_name: string;
  version: string;
  model_type: string;
  accuracy: number;
  win_rate: number;
  sharpe_ratio: number;
  max_drawdown: number;
  profit_factor: number;
  status: string;
  created_at: string;
}

interface TrainingSession {
  id: string;
  model_id: string;
  epochs: number;
  train_accuracy: number;
  val_accuracy: number;
  status: string;
  created_at: string;
}

interface PatternPerformance {
  pattern_name: string;
  symbol: string;
  total_occurrences: number;
  win_rate: number;
  avg_profit: number;
  profit_factor: number;
}

export function MLDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'overview' | 'models' | 'training' | 'patterns' | 'data'>('overview');
  const [models, setModels] = useState<MLModel[]>([]);
  const [trainingSessions, setTrainingSessions] = useState<TrainingSession[]>([]);
  const [patterns, setPatterns] = useState<PatternPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewModelForm, setShowNewModelForm] = useState(false);

  const [newModelForm, setNewModelForm] = useState({
    model_name: '',
    model_type: 'lstm',
    start_date: '2020-01-01',
    end_date: '2024-12-31',
    epochs: 50,
    batch_size: 32,
    learning_rate: 0.001
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [modelsData, sessionsData, patternsData] = await Promise.all([
        supabase.from('ml_models').select('*').order('created_at', { ascending: false }),
        supabase.from('ml_training_sessions').select('*').order('created_at', { ascending: false }).limit(10),
        supabase.from('pattern_performance').select('*').order('win_rate', { ascending: false }).limit(20)
      ]);

      if (modelsData.data) setModels(modelsData.data);
      if (sessionsData.data) setTrainingSessions(sessionsData.data);
      if (patternsData.data) setPatterns(patternsData.data);
    } catch (error) {
      console.error('Error loading ML data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleStartTraining() {
    if (!newModelForm.model_name) {
      alert(t('mlDashboard.trainModal.errorNoName'));
      return;
    }

    try {
      const { data: model, error: modelError } = await supabase.from('ml_models').insert({
        model_name: newModelForm.model_name,
        version: 'v1.0',
        model_type: newModelForm.model_type,
        status: 'training'
      }).select().single();

      if (modelError) throw modelError;

      const { error: sessionError } = await supabase.from('ml_training_sessions').insert({
        model_id: model.id,
        start_date: newModelForm.start_date,
        end_date: newModelForm.end_date,
        epochs: newModelForm.epochs,
        batch_size: newModelForm.batch_size,
        learning_rate: newModelForm.learning_rate,
        status: 'pending'
      });

      if (sessionError) throw sessionError;

      alert(t('success.created'));
      setShowNewModelForm(false);
      loadData();
    } catch (error: any) {
      console.error('Error starting training:', error);
      alert(t('errors.general') + ': ' + error.message);
    }
  }

  const stats = {
    totalModels: models.length,
    productionModels: models.filter(m => m.status === 'production').length,
    avgAccuracy: models.length > 0 ? models.reduce((sum, m) => sum + (m.accuracy || 0), 0) / models.length : 0,
    bestWinRate: models.length > 0 ? Math.max(...models.map(m => m.win_rate || 0)) : 0
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t('mlDashboard.title')}</h1>
            <p className="text-gray-600 mt-1">{t('mlDashboard.subtitle')}</p>
          </div>
          <button
            onClick={() => setShowNewModelForm(true)}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg flex items-center gap-2"
          >
            <Brain className="w-5 h-5" />
            {t('mlDashboard.trainNewModel')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <Database className="w-10 h-10 opacity-80" />
            <span className="text-2xl font-bold">{stats.totalModels}</span>
          </div>
          <h3 className="text-sm font-medium opacity-90">{t('mlDashboard.totalModels')}</h3>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <CheckCircle className="w-10 h-10 opacity-80" />
            <span className="text-2xl font-bold">{stats.productionModels}</span>
          </div>
          <h3 className="text-sm font-medium opacity-90">{t('mlDashboard.inProduction')}</h3>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <Target className="w-10 h-10 opacity-80" />
            <span className="text-2xl font-bold">{stats.avgAccuracy.toFixed(1)}%</span>
          </div>
          <h3 className="text-sm font-medium opacity-90">{t('mlDashboard.avgAccuracy')}</h3>
        </div>

        <div className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-10 h-10 opacity-80" />
            <span className="text-2xl font-bold">{stats.bestWinRate.toFixed(1)}%</span>
          </div>
          <h3 className="text-sm font-medium opacity-90">{t('mlDashboard.bestWinRate')}</h3>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', label: t('mlDashboard.tabs.overview'), icon: Activity },
              { id: 'models', label: t('mlDashboard.tabs.models'), icon: Brain },
              { id: 'training', label: t('mlDashboard.tabs.training'), icon: Zap },
              { id: 'patterns', label: t('mlDashboard.tabs.patterns'), icon: BarChart3 },
              { id: 'data', label: t('mlDashboard.tabs.data'), icon: Database }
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
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-blue-500 rounded-lg">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-2">ML System Overview</h3>
                    <p className="text-gray-700 mb-4">
                      System learns from 10 years of market history, detects 61+ patterns, and auto-optimizes strategies.
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs text-gray-600 mb-1">Historical Data</p>
                        <p className="text-xl font-bold text-blue-600">2.4M+ Candles</p>
                      </div>
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs text-gray-600 mb-1">Patterns Detected</p>
                        <p className="text-xl font-bold text-green-600">61 Types</p>
                      </div>
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs text-gray-600 mb-1">News Events</p>
                        <p className="text-xl font-bold text-orange-600">10K+ Events</p>
                      </div>
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs text-gray-600 mb-1">Training Time</p>
                        <p className="text-xl font-bold text-pink-600">~2-4 hours</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Training Sessions</h3>
                <div className="space-y-3">
                  {trainingSessions.slice(0, 5).map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${
                          session.status === 'completed' ? 'bg-green-100' :
                          session.status === 'running' ? 'bg-blue-100' :
                          session.status === 'failed' ? 'bg-red-100' : 'bg-gray-100'
                        }`}>
                          {session.status === 'completed' && <CheckCircle className="w-5 h-5 text-green-600" />}
                          {session.status === 'running' && <Clock className="w-5 h-5 text-blue-600 animate-spin" />}
                          {session.status === 'failed' && <AlertCircle className="w-5 h-5 text-red-600" />}
                          {session.status === 'pending' && <Clock className="w-5 h-5 text-gray-600" />}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Training Session</p>
                          <p className="text-sm text-gray-600">
                            {session.epochs} epochs • {session.train_accuracy ? `${session.train_accuracy.toFixed(2)}% accuracy` : 'In progress'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                          session.status === 'completed' ? 'bg-green-100 text-green-700' :
                          session.status === 'running' ? 'bg-blue-100 text-blue-700' :
                          session.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {session.status}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(session.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {trainingSessions.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No training sessions yet. Start training your first model!
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'models' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">All ML Models</h3>
                <div className="flex gap-2">
                  <button className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
                    Compare Models
                  </button>
                  <button className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                    Export Models
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Model</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Accuracy</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Win Rate</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sharpe</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {models.map((model) => (
                      <tr key={model.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-gray-900">{model.model_name}</p>
                            <p className="text-xs text-gray-500">{model.version}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                            {model.model_type.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {model.accuracy ? `${model.accuracy.toFixed(1)}%` : 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {model.win_rate ? `${model.win_rate.toFixed(1)}%` : 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {model.sharpe_ratio ? model.sharpe_ratio.toFixed(2) : 'N/A'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            model.status === 'production' ? 'bg-green-100 text-green-700' :
                            model.status === 'testing' ? 'bg-yellow-100 text-yellow-700' :
                            model.status === 'training' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {model.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button className="text-sm text-blue-600 hover:text-blue-700">View</button>
                            <button className="text-sm text-green-600 hover:text-green-700">Deploy</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {models.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No models yet. Train your first ML model!
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'patterns' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Candlestick Pattern Performance</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {patterns.map((pattern, idx) => (
                  <div key={idx} className="bg-gradient-to-r from-gray-50 to-white border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-bold text-gray-900">{pattern.pattern_name}</h4>
                        <p className="text-xs text-gray-600">{pattern.symbol}</p>
                      </div>
                      <span className={`px-3 py-1 text-sm font-bold rounded-full ${
                        pattern.win_rate >= 70 ? 'bg-green-100 text-green-700' :
                        pattern.win_rate >= 50 ? 'bg-blue-100 text-blue-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {pattern.win_rate ? pattern.win_rate.toFixed(1) : 0}%
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <p className="text-xs text-gray-600">Occurrences</p>
                        <p className="text-sm font-bold text-gray-900">{pattern.total_occurrences}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Avg Profit</p>
                        <p className="text-sm font-bold text-green-600">${pattern.avg_profit?.toFixed(2) || '0'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Profit Factor</p>
                        <p className="text-sm font-bold text-blue-600">{pattern.profit_factor?.toFixed(2) || '0'}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {patterns.length === 0 && (
                  <div className="col-span-2 text-center py-8 text-gray-500">
                    No pattern data yet. Start collecting pattern performance data!
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'training' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Training Sessions</h3>
              <div className="space-y-3">
                {trainingSessions.map((session) => (
                  <div key={session.id} className="border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          session.status === 'completed' ? 'bg-green-100' :
                          session.status === 'running' ? 'bg-blue-100' :
                          'bg-gray-100'
                        }`}>
                          <Zap className="w-5 h-5 text-gray-700" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Session #{session.id.slice(0, 8)}</p>
                          <p className="text-sm text-gray-600">{session.epochs} epochs</p>
                        </div>
                      </div>
                      <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                        session.status === 'completed' ? 'bg-green-100 text-green-700' :
                        session.status === 'running' ? 'bg-blue-100 text-blue-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {session.status}
                      </span>
                    </div>

                    {session.train_accuracy && (
                      <div className="grid grid-cols-3 gap-4 bg-gray-50 rounded-lg p-3">
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Train Accuracy</p>
                          <p className="text-lg font-bold text-blue-600">{session.train_accuracy.toFixed(2)}%</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Val Accuracy</p>
                          <p className="text-lg font-bold text-green-600">{session.val_accuracy?.toFixed(2) || 'N/A'}%</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Status</p>
                          <p className="text-lg font-bold text-gray-900">{session.status}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {trainingSessions.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No training sessions yet. Start your first training!
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Historical Data Collection</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Total Candles</p>
                    <p className="text-xl font-bold text-blue-600">2.4M+</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Symbols</p>
                    <p className="text-xl font-bold text-green-600">10</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Timeframes</p>
                    <p className="text-xl font-bold text-orange-600">7</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-600 mb-1">Years of Data</p>
                    <p className="text-xl font-bold text-pink-600">10+</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Download Historical Data
                  </button>
                  <button className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Upload Custom Data
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">News Events Database</h3>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total News Events</p>
                      <p className="text-2xl font-bold text-gray-900">10,245</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">High Impact Events</p>
                      <p className="text-2xl font-bold text-red-600">2,450</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showNewModelForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">{t('mlDashboard.trainModal.title')}</h2>
              <p className="text-gray-600 mt-1">{t('mlDashboard.trainModal.subtitle')}</p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('mlDashboard.trainModal.modelName')}</label>
                <input
                  type="text"
                  value={newModelForm.model_name}
                  onChange={(e) => setNewModelForm({ ...newModelForm, model_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t('mlDashboard.trainModal.modelNamePlaceholder')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('mlDashboard.trainModal.modelType')}</label>
                <select
                  value={newModelForm.model_type}
                  onChange={(e) => setNewModelForm({ ...newModelForm, model_type: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="lstm">{t('mlDashboard.trainModal.modelTypes.lstm')}</option>
                  <option value="cnn_lstm">{t('mlDashboard.trainModal.modelTypes.cnn_lstm')}</option>
                  <option value="dqn">{t('mlDashboard.trainModal.modelTypes.dqn')}</option>
                  <option value="ensemble">{t('mlDashboard.trainModal.modelTypes.ensemble')}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('mlDashboard.trainModal.startDate')}</label>
                  <input
                    type="date"
                    value={newModelForm.start_date}
                    onChange={(e) => setNewModelForm({ ...newModelForm, start_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t('mlDashboard.trainModal.endDate')}</label>
                  <input
                    type="date"
                    value={newModelForm.end_date}
                    onChange={(e) => setNewModelForm({ ...newModelForm, end_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Epochs</label>
                  <input
                    type="number"
                    value={newModelForm.epochs}
                    onChange={(e) => setNewModelForm({ ...newModelForm, epochs: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Batch Size</label>
                  <input
                    type="number"
                    value={newModelForm.batch_size}
                    onChange={(e) => setNewModelForm({ ...newModelForm, batch_size: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Learning Rate</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={newModelForm.learning_rate}
                    onChange={(e) => setNewModelForm({ ...newModelForm, learning_rate: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium mb-1">Training will take 2-4 hours</p>
                    <p>Make sure you have sufficient historical data downloaded before starting.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setShowNewModelForm(false)}
                className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleStartTraining}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all font-medium"
              >
                Start Training
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
