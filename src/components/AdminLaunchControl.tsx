import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  Power,
  Shield,
  Users,
  DollarSign,
  Sparkles,
  AlertCircle,
  CheckCircle,
  Settings,
  Save,
  RefreshCw,
  AlertTriangle,
  XCircle
} from 'lucide-react';


interface ReadinessMetrics {
  score: number;
  productionModels: number;
  modelsPassingThreshold: number;
  historicalDataSufficient: boolean;
  checks: {
    hasProductionModel: boolean;
    hasQualityModel: boolean;
    hasSufficientData: boolean;
  };
  recommendations: string[];
}

export function AdminLaunchControl() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [readiness, setReadiness] = useState<ReadinessMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ vi: '', en: '' });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const { data: settingsData } = await supabase
        .from('system_settings')
        .select('key, value, description');

      if (settingsData) {
        const settingsMap: Record<string, any> = {};
        settingsData.forEach((setting) => {
          settingsMap[setting.key] = setting.value;
        });
        setSettings(settingsMap);

        if (settingsMap.ml_bot_launch_message) {
          setMessage(settingsMap.ml_bot_launch_message);
        }
      }

      await calculateReadiness();
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  }

  async function calculateReadiness() {
    try {
      const [modelsData, historicalDataData] = await Promise.all([
        supabase.from('ml_models').select('*'),
        supabase.from('historical_data').select('symbol, timeframe', { count: 'exact', head: true })
      ]);

      const models = modelsData.data || [];
      const productionModels = models.filter((m) => m.is_production).length;
      const modelsPassingThreshold = models.filter(
        (m) => m.quality_score >= 85 && m.win_rate >= 65
      ).length;

      let score = 0;
      if (productionModels >= 1) score += 40;
      if (modelsPassingThreshold >= 1) score += 30;
      if ((historicalDataData.count || 0) >= 100) score += 30;

      const recommendations: string[] = [];
      if (productionModels === 0) {
        recommendations.push('Set at least 1 model to production status');
      }
      if (modelsPassingThreshold === 0) {
        recommendations.push('Train models to meet quality thresholds (Win Rate ≥ 65%, Quality Score ≥ 85%)');
      }
      if ((historicalDataData.count || 0) < 100) {
        recommendations.push('Fetch more historical data for better model training');
      }
      if (score >= 85) {
        recommendations.push('System ready for launch! 🚀');
      }

      setReadiness({
        score,
        productionModels,
        modelsPassingThreshold,
        historicalDataSufficient: (historicalDataData.count || 0) >= 100,
        checks: {
          hasProductionModel: productionModels >= 1,
          hasQualityModel: modelsPassingThreshold >= 1,
          hasSufficientData: (historicalDataData.count || 0) >= 100,
        },
        recommendations,
      });

      await supabase.rpc('calculate_ml_readiness_score');
    } catch (error) {
      console.error('Error calculating readiness:', error);
    }
  }

  async function handleToggleSetting(key: string, currentValue: boolean) {
    if (key === 'ml_bot_enabled' && !currentValue && readiness && readiness.score < 85) {
      const confirm = window.confirm(
        `Readiness score is ${readiness.score}%. Recommended minimum is 85%.\n\n` +
        `Are you sure you want to enable ML Bot?`
      );
      if (!confirm) return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({
          value: !currentValue,
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq('key', key);

      if (error) throw error;

      await loadData();

      if (key === 'ml_bot_enabled' && !currentValue) {
        alert('ML Bot has been ENABLED! Users can now create ML-powered bots.');
        await notifyWaitlist();
      }
    } catch (error) {
      console.error('Error updating setting:', error);
      alert('Failed to update setting');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveMessage() {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({
          value: message,
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq('key', 'ml_bot_launch_message');

      if (error) throw error;

      alert('Launch message updated successfully!');
      await loadData();
    } catch (error) {
      console.error('Error updating message:', error);
      alert('Failed to update message');
    } finally {
      setSaving(false);
    }
  }

  async function notifyWaitlist() {
    try {
      const { data: waitlist } = await supabase
        .from('launch_waitlist')
        .select('*')
        .eq('notified', false);

      if (waitlist && waitlist.length > 0) {
        alert(`${waitlist.length} users will be notified via email about ML Bot launch.`);
      }
    } catch (error) {
      console.error('Error checking waitlist:', error);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading launch control...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
              <Settings className="w-8 h-8" />
              ML Bot Launch Control
            </h2>
            <p className="text-blue-100">Manage ML Bot availability and system readiness</p>
          </div>
          <button
            onClick={() => loadData()}
            className="p-3 bg-white/20 hover:bg-white/30 rounded-lg transition"
            disabled={loading}
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {readiness && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600" />
            System Readiness
          </h3>

          <div className="text-center mb-6">
            <div
              className={`inline-flex items-center justify-center w-32 h-32 rounded-full mb-4 ${
                readiness.score >= 85
                  ? 'bg-green-100'
                  : readiness.score >= 60
                  ? 'bg-amber-100'
                  : 'bg-red-100'
              }`}
            >
              <div>
                <div
                  className={`text-4xl font-bold ${
                    readiness.score >= 85
                      ? 'text-green-600'
                      : readiness.score >= 60
                      ? 'text-amber-600'
                      : 'text-red-600'
                  }`}
                >
                  {readiness.score}%
                </div>
                <div className="text-xs text-gray-600 mt-1">Readiness</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Production Models</span>
                {readiness.checks.hasProductionModel ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600" />
                )}
              </div>
              <p className="text-2xl font-bold text-gray-900">{readiness.productionModels}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Quality Models</span>
                {readiness.checks.hasQualityModel ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600" />
                )}
              </div>
              <p className="text-2xl font-bold text-gray-900">{readiness.modelsPassingThreshold}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Historical Data</span>
                {readiness.checks.hasSufficientData ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600" />
                )}
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {readiness.checks.hasSufficientData ? 'Sufficient' : 'Insufficient'}
              </p>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Recommendations
            </h4>
            <ul className="space-y-1 text-sm text-blue-700">
              {readiness.recommendations.map((rec, idx) => (
                <li key={idx}>• {rec}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Power className="w-5 h-5 text-blue-600" />
          Feature Toggles
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <Shield className="w-5 h-5 text-blue-600" />
                <h4 className="font-medium text-gray-900">ML Bot Enabled</h4>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    settings.ml_bot_enabled
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {settings.ml_bot_enabled ? 'LIVE' : 'DISABLED'}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                Master switch to enable/disable ML Bot feature for all users
              </p>
            </div>
            <button
              onClick={() => handleToggleSetting('ml_bot_enabled', settings.ml_bot_enabled)}
              disabled={saving}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                settings.ml_bot_enabled ? 'bg-green-500' : 'bg-gray-300'
              } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  settings.ml_bot_enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <DollarSign className="w-5 h-5 text-blue-600" />
                <h4 className="font-medium text-gray-900">Trial Enabled</h4>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    settings.ml_bot_trial_enabled
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {settings.ml_bot_trial_enabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                Enable trial system (free until first win) when ML Bot is enabled
              </p>
            </div>
            <button
              onClick={() => handleToggleSetting('ml_bot_trial_enabled', settings.ml_bot_trial_enabled)}
              disabled={saving}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                settings.ml_bot_trial_enabled ? 'bg-green-500' : 'bg-gray-300'
              } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  settings.ml_bot_trial_enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <Users className="w-5 h-5 text-blue-600" />
                <h4 className="font-medium text-gray-900">Beta Testing</h4>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    settings.beta_testing_enabled
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {settings.beta_testing_enabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                Allow Pro/Enterprise users to access ML Bot before public launch
              </p>
            </div>
            <button
              onClick={() => handleToggleSetting('beta_testing_enabled', settings.beta_testing_enabled)}
              disabled={saving}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                settings.beta_testing_enabled ? 'bg-green-500' : 'bg-gray-300'
              } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  settings.beta_testing_enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Launch Message</h3>
        <p className="text-sm text-gray-600 mb-4">
          Customize the message shown to users when ML Bot is not yet available
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vietnamese Message
            </label>
            <textarea
              value={message.vi}
              onChange={(e) => setMessage({ ...message, vi: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Đang nâng cấp hệ thống ML..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              English Message
            </label>
            <textarea
              value={message.en}
              onChange={(e) => setMessage({ ...message, en: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="ML system is being upgraded..."
            />
          </div>

          <button
            onClick={handleSaveMessage}
            disabled={saving}
            className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Launch Message'}
          </button>
        </div>
      </div>

      <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6">
        <div className="flex items-start gap-3 mb-6">
          <AlertTriangle className="w-8 h-8 text-red-600 flex-shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-red-900 mb-2">Emergency Controls</h3>
            <p className="text-red-700 text-sm">
              Use these controls only in critical situations. Emergency disable will immediately block
              all ML Bot access and create an incident report.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <EmergencyDisableButton />
        </div>
      </div>
    </div>
  );
}

function EmergencyDisableButton() {
  const { user } = useAuth();
  const [showConfirm, setShowConfirm] = useState(false);
  const [reason, setReason] = useState('');
  const [disabling, setDisabling] = useState(false);

  async function handleEmergencyDisable() {
    if (!reason.trim()) {
      alert('Please provide a reason for emergency disable');
      return;
    }

    const confirm = window.confirm(
      '⚠️ EMERGENCY DISABLE ⚠️\n\n' +
      'This will:\n' +
      '- Immediately disable ML Bot for ALL users\n' +
      '- Disable beta testing\n' +
      '- Deactivate all active ML bots\n' +
      '- Create a critical incident report\n\n' +
      'Are you absolutely sure?'
    );

    if (!confirm) return;

    setDisabling(true);
    try {
      const { data, error } = await supabase.rpc('emergency_disable_ml_bot', {
        p_admin_id: user?.id,
        p_reason: reason,
      });

      if (error) throw error;

      alert(
        `Emergency disable successful!\n\n` +
        `Incident ID: ${data.incident_id}\n` +
        `Affected users: ${data.affected_users}\n\n` +
        `All ML Bot access has been disabled.`
      );

      setShowConfirm(false);
      setReason('');
      window.location.reload();
    } catch (error) {
      console.error('Error during emergency disable:', error);
      alert('Failed to execute emergency disable. Check console for details.');
    } finally {
      setDisabling(false);
    }
  }

  if (!showConfirm) {
    return (
      <button
        onClick={() => setShowConfirm(true)}
        className="w-full py-4 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold flex items-center justify-center gap-3 transition"
      >
        <XCircle className="w-6 h-6" />
        EMERGENCY DISABLE ML BOT
      </button>
    );
  }

  return (
    <div className="bg-white rounded-lg border-2 border-red-600 p-6 space-y-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
        <div>
          <h4 className="font-bold text-red-900 mb-2">Confirm Emergency Disable</h4>
          <p className="text-sm text-gray-700 mb-4">
            This action will immediately disable ML Bot globally. Provide a detailed reason:
          </p>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            className="w-full px-4 py-2 border-2 border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent mb-4"
            placeholder="Example: Critical bug causing incorrect predictions, users reporting losses..."
            autoFocus
          />

          <div className="flex gap-3">
            <button
              onClick={() => {
                setShowConfirm(false);
                setReason('');
              }}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition"
              disabled={disabling}
            >
              Cancel
            </button>
            <button
              onClick={handleEmergencyDisable}
              disabled={disabling || !reason.trim()}
              className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold disabled:opacity-50 transition"
            >
              {disabling ? 'Disabling...' : 'CONFIRM DISABLE'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
