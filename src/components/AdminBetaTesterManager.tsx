import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  Users,
  UserPlus,
  Mail,

  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  Trash2,
  AlertCircle,
  Activity,
  Award
} from 'lucide-react';

interface BetaTester {
  id: string;
  user_id: string;
  invited_at: string;
  activated_at: string | null;
  status: 'invited' | 'active' | 'suspended' | 'completed';
  feedback_json: any;
  notes: string | null;
  expires_at: string | null;
  profiles: {
    full_name: string | null;
    email: string;
  };
}

interface BetaActivity {
  id: string;
  activity_type: string;
  details_json: any;
  created_at: string;
  profiles: {
    full_name: string | null;
    email: string;
  };
}

export function AdminBetaTesterManager() {
  const { user } = useAuth();
  const [testers, setTesters] = useState<BetaTester[]>([]);
  const [activities, setActivities] = useState<BetaActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteNotes, setInviteNotes] = useState('');
  const [selectedTester, setSelectedTester] = useState<BetaTester | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [testersData, activitiesData] = await Promise.all([
        supabase
          .from('beta_testers')
          .select(`
            *,
            profiles:user_id (full_name, email)
          `)
          .order('invited_at', { ascending: false }),
        supabase
          .from('beta_test_activity')
          .select(`
            *,
            profiles:user_id (full_name, email)
          `)
          .order('created_at', { ascending: false })
          .limit(50)
      ]);

      if (testersData.data) setTesters(testersData.data as any);
      if (activitiesData.data) setActivities(activitiesData.data as any);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleInvite() {
    if (!inviteEmail) {
      alert('Please enter an email address');
      return;
    }

    try {
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id, email')
        .ilike('email', inviteEmail)
        .maybeSingle();

      if (!existingUser) {
        alert('User not found. They need to register first.');
        return;
      }

      const { error } = await supabase.from('beta_testers').insert({
        user_id: existingUser.id,
        invited_by: user?.id,
        notes: inviteNotes,
        status: 'invited',
      });

      if (error) {
        if (error.code === '23505') {
          alert('This user is already a beta tester!');
        } else {
          throw error;
        }
      } else {
        alert('Beta tester invited successfully!');
        setShowInviteForm(false);
        setInviteEmail('');
        setInviteNotes('');
        await loadData();
      }
    } catch (error) {
      console.error('Error inviting beta tester:', error);
      alert('Failed to invite beta tester');
    }
  }

  async function handleStatusChange(testerId: string, newStatus: string) {
    try {
      const { error } = await supabase
        .from('beta_testers')
        .update({ status: newStatus })
        .eq('id', testerId);

      if (error) throw error;
      await loadData();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    }
  }

  async function handleRemoveTester(testerId: string) {
    const confirm = window.confirm(
      'Remove this beta tester? They will lose ML Bot access immediately.'
    );
    if (!confirm) return;

    try {
      const { error } = await supabase.from('beta_testers').delete().eq('id', testerId);

      if (error) throw error;
      await loadData();
    } catch (error) {
      console.error('Error removing tester:', error);
      alert('Failed to remove tester');
    }
  }

  const stats = {
    total: testers.length,
    active: testers.filter((t) => t.status === 'active').length,
    invited: testers.filter((t) => t.status === 'invited').length,
    suspended: testers.filter((t) => t.status === 'suspended').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading beta testers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-8 h-8 text-blue-600" />
            Beta Tester Management
          </h2>
          <p className="text-gray-600 mt-1">Manage early access users for ML Bot testing</p>
        </div>
        <button
          onClick={() => setShowInviteForm(true)}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          Invite Beta Tester
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Total Testers</span>
            <Users className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Active</span>
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-600">{stats.active}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Invited</span>
            <Mail className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-amber-600">{stats.invited}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Suspended</span>
            <XCircle className="w-5 h-5 text-red-600" />
          </div>
          <p className="text-3xl font-bold text-red-600">{stats.suspended}</p>
        </div>
      </div>

      {showInviteForm && (
        <div className="bg-white rounded-xl shadow-lg border-2 border-blue-500 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Invite Beta Tester</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                User Email
              </label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="user@example.com"
              />
              <p className="text-xs text-gray-500 mt-1">User must be registered in the system</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (Optional)
              </label>
              <textarea
                value={inviteNotes}
                onChange={(e) => setInviteNotes(e.target.value)}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Why this user was selected for beta testing..."
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowInviteForm(false);
                  setInviteEmail('');
                  setInviteNotes('');
                }}
                className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleInvite}
                className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
              >
                Send Invitation
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-bold text-gray-900">Beta Testers</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Invited
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Activated
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Notes
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {testers.map((tester) => (
                <tr key={tester.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="font-medium text-gray-900">
                        {tester.profiles?.full_name || 'Unknown'}
                      </div>
                      <div className="text-sm text-gray-500">{tester.profiles?.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        tester.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : tester.status === 'invited'
                          ? 'bg-amber-100 text-amber-700'
                          : tester.status === 'suspended'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {tester.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(tester.invited_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {tester.activated_at
                      ? new Date(tester.activated_at).toLocaleDateString()
                      : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {tester.notes ? (
                      <div className="max-w-xs truncate">{tester.notes}</div>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-2">
                      {tester.status === 'invited' && (
                        <button
                          onClick={() => handleStatusChange(tester.id, 'active')}
                          className="text-green-600 hover:text-green-900"
                          title="Activate"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                      )}
                      {tester.status === 'active' && (
                        <button
                          onClick={() => handleStatusChange(tester.id, 'suspended')}
                          className="text-amber-600 hover:text-amber-900"
                          title="Suspend"
                        >
                          <Clock className="w-5 h-5" />
                        </button>
                      )}
                      {tester.status === 'suspended' && (
                        <button
                          onClick={() => handleStatusChange(tester.id, 'active')}
                          className="text-green-600 hover:text-green-900"
                          title="Reactivate"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedTester(tester)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View Details"
                      >
                        <MessageSquare className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleRemoveTester(tester.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Remove"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {testers.length === 0 && (
            <div className="text-center py-12">
              <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No beta testers yet. Invite your first tester!</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-6 h-6 text-blue-600" />
          <h3 className="text-lg font-bold text-gray-900">Recent Activity</h3>
        </div>

        <div className="space-y-3">
          {activities.slice(0, 10).map((activity) => (
            <div key={activity.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Activity className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">
                    {activity.profiles?.full_name || activity.profiles?.email}
                  </span>
                  <span className="text-sm text-gray-500">•</span>
                  <span className="text-sm text-gray-600">{activity.activity_type}</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {new Date(activity.created_at).toLocaleString()}
                </div>
              </div>
            </div>
          ))}

          {activities.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p>No activity yet</p>
            </div>
          )}
        </div>
      </div>

      {selectedTester && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedTester(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-gray-900 mb-4">Beta Tester Details</h3>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">User</label>
                <p className="text-gray-900">
                  {selectedTester.profiles?.full_name} ({selectedTester.profiles?.email})
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Status</label>
                <p className="text-gray-900 capitalize">{selectedTester.status}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Notes</label>
                <p className="text-gray-900">{selectedTester.notes || 'No notes'}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Feedback</label>
                <pre className="text-sm text-gray-900 bg-gray-50 p-3 rounded-lg overflow-auto">
                  {JSON.stringify(selectedTester.feedback_json, null, 2)}
                </pre>
              </div>

              <button
                onClick={() => setSelectedTester(null)}
                className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
