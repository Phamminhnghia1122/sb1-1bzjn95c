import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Edit,
  Save,

  AlertTriangle,
  TrendingUp,
  Briefcase,
  Scale,
  Megaphone,
  Folder,
  ExternalLink
} from 'lucide-react';

interface ChecklistItem {
  id: string;
  category: 'technical' | 'business' | 'legal' | 'marketing' | 'other';
  item_name: string;
  description: string | null;
  is_required: boolean;
  is_completed: boolean;
  completed_by: string | null;
  completed_at: string | null;
  evidence_url: string | null;
  sort_order: number;
}

const categoryIcons = {
  technical: TrendingUp,
  business: Briefcase,
  legal: Scale,
  marketing: Megaphone,
  other: Folder,
};

const categoryColors = {
  technical: 'blue',
  business: 'green',
  legal: 'purple',
  marketing: 'pink',
  other: 'gray',
};

export function AdminLaunchChecklist() {
  const { user } = useAuth();
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [editForm, setEditForm] = useState<Partial<ChecklistItem>>({});
  const [readinessPercentage, setReadinessPercentage] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [itemsData, readinessData] = await Promise.all([
        supabase.from('launch_checklist').select('*').order('sort_order'),
        supabase.rpc('get_launch_readiness_percentage')
      ]);

      if (itemsData.data) setItems(itemsData.data);
      if (readinessData.data !== null) setReadinessPercentage(readinessData.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function toggleComplete(item: ChecklistItem) {
    try {
      const newCompleted = !item.is_completed;
      const { error } = await supabase
        .from('launch_checklist')
        .update({
          is_completed: newCompleted,
          completed_by: newCompleted ? user?.id : null,
          completed_at: newCompleted ? new Date().toISOString() : null,
        })
        .eq('id', item.id);

      if (error) throw error;
      await loadData();
    } catch (error) {
      console.error('Error toggling completion:', error);
      alert('Failed to update item');
    }
  }

  async function handleSave() {
    if (!editForm.id) return;

    try {
      const { error } = await supabase
        .from('launch_checklist')
        .update({
          item_name: editForm.item_name,
          description: editForm.description,
          is_required: editForm.is_required,
          evidence_url: editForm.evidence_url,
          category: editForm.category,
          sort_order: editForm.sort_order,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editForm.id);

      if (error) throw error;

      setEditing(null);
      setEditForm({});
      await loadData();
    } catch (error) {
      console.error('Error saving item:', error);
      alert('Failed to save item');
    }
  }

  async function handleCreate() {
    if (!editForm.item_name || !editForm.category) {
      alert('Please fill in required fields');
      return;
    }

    try {
      const { error } = await supabase.from('launch_checklist').insert({
        item_name: editForm.item_name,
        description: editForm.description,
        category: editForm.category,
        is_required: editForm.is_required !== false,
        sort_order: editForm.sort_order || items.length + 1,
      });

      if (error) throw error;

      setShowNewForm(false);
      setEditForm({});
      await loadData();
    } catch (error) {
      console.error('Error creating item:', error);
      alert('Failed to create item');
    }
  }

  async function handleDelete(itemId: string) {
    const confirm = window.confirm('Delete this checklist item?');
    if (!confirm) return;

    try {
      const { error } = await supabase.from('launch_checklist').delete().eq('id', itemId);

      if (error) throw error;
      await loadData();
    } catch (error) {
      console.error('Error deleting item:', error);
      alert('Failed to delete item');
    }
  }

  const groupedItems = items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, ChecklistItem[]>);

  const stats = {
    total: items.length,
    completed: items.filter((i) => i.is_completed).length,
    required: items.filter((i) => i.is_required).length,
    requiredCompleted: items.filter((i) => i.is_required && i.is_completed).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading checklist...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CheckSquare className="w-8 h-8 text-blue-600" />
            Launch Checklist
          </h2>
          <p className="text-gray-600 mt-1">Track pre-launch tasks and ensure nothing is forgotten</p>
        </div>
        <button
          onClick={() => setShowNewForm(true)}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Item
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-medium text-gray-600">Launch Readiness</h3>
              <p className="text-3xl font-bold text-gray-900 mt-1">{readinessPercentage}%</p>
            </div>
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center ${
                readinessPercentage >= 100
                  ? 'bg-green-100'
                  : readinessPercentage >= 80
                  ? 'bg-blue-100'
                  : readinessPercentage >= 50
                  ? 'bg-amber-100'
                  : 'bg-red-100'
              }`}
            >
              <span
                className={`text-2xl font-bold ${
                  readinessPercentage >= 100
                    ? 'text-green-600'
                    : readinessPercentage >= 80
                    ? 'text-blue-600'
                    : readinessPercentage >= 50
                    ? 'text-amber-600'
                    : 'text-red-600'
                }`}
              >
                {readinessPercentage}
              </span>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                readinessPercentage >= 100
                  ? 'bg-green-500'
                  : readinessPercentage >= 80
                  ? 'bg-blue-500'
                  : readinessPercentage >= 50
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${readinessPercentage}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Based on required items only</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-4">Progress</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700">Total Items</span>
              <span className="font-bold text-gray-900">{stats.total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700">Completed</span>
              <span className="font-bold text-green-600">{stats.completed}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700">Required Completed</span>
              <span className="font-bold text-blue-600">
                {stats.requiredCompleted} / {stats.required}
              </span>
            </div>
          </div>
        </div>
      </div>

      {readinessPercentage < 100 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium text-amber-900 mb-1">Launch Not Ready</h4>
            <p className="text-sm text-amber-800">
              Complete all required checklist items before launching ML Bot. Missing{' '}
              {stats.required - stats.requiredCompleted} required items.
            </p>
          </div>
        </div>
      )}

      {showNewForm && (
        <div className="bg-white rounded-xl shadow-lg border-2 border-blue-500 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Add New Checklist Item</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Item Name</label>
              <input
                type="text"
                value={editForm.item_name || ''}
                onChange={(e) => setEditForm({ ...editForm, item_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Task name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select
                value={editForm.category || 'other'}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="technical">Technical</option>
                <option value="business">Business</option>
                <option value="legal">Legal</option>
                <option value="marketing">Marketing</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                value={editForm.description || ''}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="What needs to be done..."
              />
            </div>
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editForm.is_required !== false}
                  onChange={(e) => setEditForm({ ...editForm, is_required: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Required for launch</span>
              </label>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setShowNewForm(false);
                setEditForm({});
              }}
              className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
            >
              Add Item
            </button>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {Object.entries(groupedItems).map(([category, categoryItems]) => {
          const Icon = categoryIcons[category as keyof typeof categoryIcons];
          const color = categoryColors[category as keyof typeof categoryColors];
          const completed = categoryItems.filter((i) => i.is_completed).length;
          const total = categoryItems.length;

          return (
            <div key={category} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 bg-${color}-100 rounded-lg`}>
                    <Icon className={`w-6 h-6 text-${color}-600`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 capitalize">{category}</h3>
                    <p className="text-sm text-gray-600">
                      {completed} / {total} completed
                    </p>
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-400">
                  {Math.round((completed / total) * 100)}%
                </div>
              </div>

              <div className="space-y-2">
                {categoryItems.map((item) => {
                  const isEditing = editing === item.id;
                  const currentForm = isEditing ? editForm : item;

                  return (
                    <div
                      key={item.id}
                      className={`p-4 border rounded-lg transition ${
                        item.is_completed ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={currentForm.item_name || ''}
                            onChange={(e) => setEditForm({ ...editForm, item_name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg font-medium"
                          />
                          <textarea
                            value={currentForm.description || ''}
                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          />
                          <input
                            type="url"
                            value={currentForm.evidence_url || ''}
                            onChange={(e) => setEditForm({ ...editForm, evidence_url: e.target.value })}
                            placeholder="Evidence URL (optional)"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={handleSave}
                              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
                            >
                              <Save className="w-4 h-4" />
                              Save
                            </button>
                            <button
                              onClick={() => {
                                setEditing(null);
                                setEditForm({});
                              }}
                              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3">
                          <button
                            onClick={() => toggleComplete(item)}
                            className={`mt-1 flex-shrink-0 ${
                              item.is_completed ? 'text-green-600' : 'text-gray-400'
                            }`}
                          >
                            {item.is_completed ? (
                              <CheckSquare className="w-6 h-6" />
                            ) : (
                              <Square className="w-6 h-6" />
                            )}
                          </button>

                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <h4
                                  className={`font-medium ${
                                    item.is_completed ? 'text-green-900 line-through' : 'text-gray-900'
                                  }`}
                                >
                                  {item.item_name}
                                  {item.is_required && (
                                    <span className="ml-2 text-xs text-red-600 font-bold">
                                      REQUIRED
                                    </span>
                                  )}
                                </h4>
                                {item.description && (
                                  <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                                )}
                                {item.evidence_url && (
                                  <a
                                    href={item.evidence_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 hover:underline mt-1 inline-flex items-center gap-1"
                                  >
                                    View Evidence <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                {item.is_completed && item.completed_at && (
                                  <p className="text-xs text-green-600 mt-1">
                                    Completed {new Date(item.completed_at).toLocaleDateString()}
                                  </p>
                                )}
                              </div>

                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    setEditing(item.id);
                                    setEditForm(item);
                                  }}
                                  className="text-blue-600 hover:text-blue-900"
                                >
                                  <Edit className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(item.id)}
                                  className="text-red-600 hover:text-red-900"
                                >
                                  <Trash2 className="w-5 h-5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
