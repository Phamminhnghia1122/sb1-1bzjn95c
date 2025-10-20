import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';
import { mt5ConnectionService } from '../lib/mt5ConnectionService';
import { useMT5Sync } from '../hooks/useMT5Sync';
import { Wallet, Plus, Trash2, CheckCircle, XCircle, DollarSign, RefreshCw, Loader2 } from 'lucide-react';

export function MT5Accounts() {
  const { user } = useAuth();
  const { mt5Accounts, setMT5Accounts } = useStore();
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [connectingAccountId, setConnectingAccountId] = useState<string | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formData, setFormData] = useState({
    account_name: '',
    login: '',
    password: '',
    server: 'MetaQuotes-Demo',
    account_type: 'demo' as 'demo' | 'live'
  });

  useEffect(() => {
    loadAccounts();
  }, [user]);

  useMT5Sync({
    accountIds: mt5Accounts.filter(acc => acc.is_connected).map(acc => acc.id),
    enabled: mt5Accounts.some(acc => acc.is_connected),
    intervalMs: 60000,
  });

  const loadAccounts = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('mt5_accounts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) setMT5Accounts(data);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    setTestingConnection(true);
    setConnectionMessage(null);

    const connectionResult = await mt5ConnectionService.testConnection({
      login: formData.login,
      password: formData.password,
      server: formData.server,
      accountType: formData.account_type,
    });

    setTestingConnection(false);

    if (!connectionResult.success) {
      setConnectionMessage({ type: 'error', text: connectionResult.message });
      return;
    }

    const { error } = await supabase.from('mt5_accounts').insert({
      user_id: user.id,
      account_name: formData.account_name,
      login: formData.login,
      encrypted_password: btoa(formData.password),
      server: formData.server,
      account_type: formData.account_type,
      balance: connectionResult.balance || 0,
      equity: connectionResult.equity || 0,
      margin: connectionResult.margin || 0,
      free_margin: connectionResult.freeMargin || 0,
      margin_level: connectionResult.marginLevel || 0,
      is_connected: true,
      last_sync_at: new Date().toISOString(),
    });

    if (!error) {
      setConnectionMessage({ type: 'success', text: connectionResult.message });
      setTimeout(() => {
        loadAccounts();
        setShowForm(false);
        setConnectionMessage(null);
        setFormData({
          account_name: '',
          login: '',
          password: '',
          server: 'MetaQuotes-Demo',
          account_type: 'demo'
        });
      }, 1500);
    }
  };

  const handleTestConnection = async (accountId: string) => {
    setConnectingAccountId(accountId);

    const result = await mt5ConnectionService.syncAccountBalance(accountId);

    if (result.success) {
      await loadAccounts();
    }

    setConnectingAccountId(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa tài khoản này?')) return;

    await supabase.from('mt5_accounts').delete().eq('id', id);
    loadAccounts();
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
          <h1 className="text-3xl font-bold text-gray-900">Tài Khoản MT5</h1>
          <p className="text-gray-600 mt-1">Quản lý kết nối tài khoản MetaTrader 5</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
        >
          <Plus className="w-5 h-5" />
          Thêm Tài Khoản
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Kết Nối Tài Khoản MT5</h2>
          {connectionMessage && (
            <div className={`mb-4 p-4 rounded-lg ${
              connectionMessage.type === 'success'
                ? 'bg-green-50 border border-green-200 text-green-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}>
              {connectionMessage.text}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên tài khoản
              </label>
              <input
                type="text"
                value={formData.account_name}
                onChange={(e) => setFormData({ ...formData, account_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Tài khoản Demo"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Login
                </label>
                <input
                  type="text"
                  value={formData.login}
                  onChange={(e) => setFormData({ ...formData, login: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="5041018805"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Server
                </label>
                <select
                  value={formData.server}
                  onChange={(e) => setFormData({ ...formData, server: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="MetaQuotes-Demo">MetaQuotes-Demo</option>
                  <option value="AcRaV4">AcRaV4</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Loại tài khoản
                </label>
                <select
                  value={formData.account_type}
                  onChange={(e) => setFormData({ ...formData, account_type: e.target.value as 'demo' | 'live' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="demo">Demo</option>
                  <option value="live">Live</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={testingConnection}
                className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {testingConnection ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Đang kiểm tra...
                  </>
                ) : (
                  'Kết Nối'
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-semibold"
              >
                Hủy
              </button>
            </div>
          </form>
        </div>
      )}

      {mt5Accounts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Wallet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Chưa có tài khoản MT5</h3>
          <p className="text-gray-600 mb-6">
            Kết nối tài khoản MT5 để bắt đầu chạy bot tự động
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
          >
            <Plus className="w-5 h-5" />
            Thêm Tài Khoản Đầu Tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mt5Accounts.map((account) => (
            <div
              key={account.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">{account.account_name}</h3>
                  <p className="text-sm text-gray-600">Login: {account.login}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    account.account_type === 'demo'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-green-100 text-green-700'
                  }`}
                >
                  {account.account_type === 'demo' ? 'Demo' : 'Live'}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Server:</span>
                  <span className="font-semibold text-gray-900">{account.server}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Balance:</span>
                  <div className="flex items-center gap-1">
                    <DollarSign className="w-4 h-4 text-gray-600" />
                    <span className="font-semibold text-gray-900">{account.balance.toFixed(2)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Equity:</span>
                  <span className="font-semibold text-gray-900">${account.equity.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Trạng thái:</span>
                  <div className="flex items-center gap-1">
                    {account.is_connected ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-green-600 font-semibold">Đã kết nối</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-red-600" />
                        <span className="text-red-600 font-semibold">Chưa kết nối</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleTestConnection(account.id)}
                  disabled={connectingAccountId === account.id}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {connectingAccountId === account.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Đang kết nối...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" />
                      Kiểm tra
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleDelete(account.id)}
                  disabled={connectingAccountId === account.id}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" />
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-semibold text-blue-900 mb-2">Hướng dẫn kết nối</h3>
        <ul className="space-y-2 text-sm text-blue-800">
          <li>• Mở MT5 và đăng nhập vào tài khoản của bạn</li>
          <li>• Lấy thông tin Login, Password và Server từ MT5</li>
          <li>• Nhập thông tin vào form trên và nhấn "Kết nối"</li>
          <li>• Bot sẽ tự động kết nối và đồng bộ dữ liệu</li>
        </ul>
      </div>
    </div>
  );
}
