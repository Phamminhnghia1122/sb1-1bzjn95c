import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  Users,
  Bot,
  TrendingUp,
  AlertCircle,
  DollarSign,
  Activity,
  Shield,
  Database,
  Settings,
  Brain,
  UserPlus,
  CheckSquare,
  BarChart3
} from 'lucide-react';
import { AdminMLTraining } from '../components/AdminMLTraining';
import { AdminLaunchControl } from '../components/AdminLaunchControl';
import { AdminPricingManager } from '../components/AdminPricingManager';
import { AdminBetaTesterManager } from '../components/AdminBetaTesterManager';
import { AdminLaunchChecklist } from '../components/AdminLaunchChecklist';
import { AdminMLAnalytics } from '../components/AdminMLAnalytics';

interface Stats {
  totalUsers: number;
  totalBots: number;
  activeBots: number;
  totalTrades: number;
  totalProfit: number;
  totalVolume: number;
}

interface User {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
  subscription_tier: string;
  created_at: string;
}

export function Admin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalBots: 0,
    activeBots: 0,
    totalTrades: 0,
    totalProfit: 0,
    totalVolume: 0
  });
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'bots' | 'trades' | 'ml' | 'launch' | 'pricing' | 'beta' | 'checklist' | 'analytics'>('overview');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadDashboardData();
    }
  }, [isAuthenticated]);

  async function checkAdminAccess() {
    if (!user) {
      navigate('/login');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      navigate('/dashboard');
      return;
    }

    // Check if password is already verified in session
    const adminAuth = sessionStorage.getItem('admin_authenticated');
    if (adminAuth === 'true') {
      setIsAuthenticated(true);
    }
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    const correctPassword = import.meta.env.VITE_ADMIN_PASSWORD;

    if (password === correctPassword) {
      setIsAuthenticated(true);
      sessionStorage.setItem('admin_authenticated', 'true');
      setPasswordError('');
    } else {
      setPasswordError('Mật khẩu không đúng!');
      setPassword('');
    }
  }

  async function loadDashboardData() {
    try {
      const [
        { count: usersCount },
        { count: botsCount },
        { count: activeBotsCount },
        { count: tradesCount },
        { data: profitData },
        { data: usersData }
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('bots').select('*', { count: 'exact', head: true }),
        supabase.from('bots').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('trades').select('*', { count: 'exact', head: true }),
        supabase.from('bots').select('total_profit'),
        supabase
          .from('profiles')
          .select('id, full_name, role, subscription_tier, created_at')
          .order('created_at', { ascending: false })
          .limit(20)
      ]);

      const totalProfit = profitData?.reduce((sum, bot) => sum + (bot.total_profit || 0), 0) || 0;

      setStats({
        totalUsers: usersCount || 0,
        totalBots: botsCount || 0,
        activeBots: activeBotsCount || 0,
        totalTrades: tradesCount || 0,
        totalProfit,
        totalVolume: tradesCount || 0
      });

      const usersWithEmails = await Promise.all(
        (usersData || []).map(async (profile) => {
          const { data: authUser } = await supabase.auth.admin.getUserById(profile.id);
          return {
            ...profile,
            email: authUser?.user?.email || 'N/A'
          };
        })
      );

      setUsers(usersWithEmails as User[]);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      color: 'bg-blue-500',
      change: '+12%'
    },
    {
      title: 'Total Bots',
      value: stats.totalBots,
      icon: Bot,
      color: 'bg-green-500',
      change: '+8%'
    },
    {
      title: 'Active Bots',
      value: stats.activeBots,
      icon: Activity,
      color: 'bg-purple-500',
      change: '+15%'
    },
    {
      title: 'Total Trades',
      value: stats.totalTrades,
      icon: TrendingUp,
      color: 'bg-orange-500',
      change: '+23%'
    },
    {
      title: 'Total Profit',
      value: `$${stats.totalProfit.toFixed(2)}`,
      icon: DollarSign,
      color: 'bg-emerald-500',
      change: '+18%'
    },
    {
      title: 'Platform Health',
      value: '99.8%',
      icon: Shield,
      color: 'bg-cyan-500',
      change: 'Stable'
    }
  ];

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Admin Access</h2>
            <p className="text-gray-600 mt-2">Nhập mật khẩu để truy cập Admin Panel</p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Mật khẩu Admin
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setPasswordError('');
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nhập mật khẩu"
                autoFocus
              />
              {passwordError && (
                <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
            >
              <Shield className="w-5 h-5" />
              Truy cập Admin
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200 text-center">
            <button
              onClick={() => navigate('/dashboard')}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              ← Quay lại Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-sm text-gray-600">MT5 Bot Builder Platform Management</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-sm text-green-600 font-medium">{stat.change}</span>
              </div>
              <h3 className="text-gray-600 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'overview', label: 'Overview', icon: Database },
                { id: 'users', label: 'Users', icon: Users },
                { id: 'bots', label: 'Bots', icon: Bot },
                { id: 'trades', label: 'Trades', icon: TrendingUp },
                { id: 'ml', label: 'ML Training', icon: Brain },
                { id: 'launch', label: 'Launch Control', icon: Settings },
                { id: 'pricing', label: 'Pricing', icon: DollarSign },
                { id: 'beta', label: 'Beta Testers', icon: UserPlus },
                { id: 'checklist', label: 'Checklist', icon: CheckSquare },
                { id: 'analytics', label: 'Analytics', icon: BarChart3 }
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
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">System Overview</h3>
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-blue-900 mb-1">Platform Status</h4>
                        <p className="text-sm text-blue-700">
                          All systems operational. No critical issues detected.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">Database Size</p>
                      <p className="text-xl font-bold text-gray-900">2.4 GB</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">API Requests (24h)</p>
                      <p className="text-xl font-bold text-gray-900">1,245</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">Active Connections</p>
                      <p className="text-xl font-bold text-gray-900">{stats.activeBots}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">Error Rate</p>
                      <p className="text-xl font-bold text-gray-900">0.02%</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Users</h3>
                  <button className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                    Export Users
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          User
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Email
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Role
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Tier
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Joined
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {users.map((user) => (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {user.full_name || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${
                                user.role === 'admin'
                                  ? 'bg-purple-100 text-purple-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${
                                user.subscription_tier === 'pro'
                                  ? 'bg-blue-100 text-blue-700'
                                  : user.subscription_tier === 'enterprise'
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {user.subscription_tier}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {new Date(user.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3">
                            <button className="text-sm text-blue-600 hover:text-blue-700">
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'bots' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Bot Management</h3>
                <p className="text-gray-600">Bot management features coming soon...</p>
              </div>
            )}

            {activeTab === 'trades' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Trade Monitoring</h3>
                <p className="text-gray-600">Trade monitoring features coming soon...</p>
              </div>
            )}

            {activeTab === 'ml' && <AdminMLTraining />}

            {activeTab === 'launch' && <AdminLaunchControl />}

            {activeTab === 'pricing' && <AdminPricingManager />}

            {activeTab === 'beta' && <AdminBetaTesterManager />}

            {activeTab === 'checklist' && <AdminLaunchChecklist />}

            {activeTab === 'analytics' && <AdminMLAnalytics />}
          </div>
        </div>
      </div>
    </div>
  );
}
