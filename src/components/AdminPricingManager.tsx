import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

import {
  DollarSign,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  TrendingUp
} from 'lucide-react';

interface PricingPlan {
  id: string;
  plan_name: string;
  display_name: string;
  price: number;
  billing_cycle: 'month' | 'year' | 'once';
  features_json: string[];
  is_active: boolean;
  discount_percent: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function AdminPricingManager() {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [showNewPlanForm, setShowNewPlanForm] = useState(false);
  const [editForm, setEditForm] = useState<Partial<PricingPlan>>({});

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('ml_bot_pricing')
        .select('*')
        .order('sort_order');

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(plan: PricingPlan) {
    setEditing(plan.id);
    setEditForm({ ...plan });
  }

  function cancelEdit() {
    setEditing(null);
    setEditForm({});
  }

  async function savePlan() {
    if (!editForm.id) return;

    try {
      const { error } = await supabase
        .from('ml_bot_pricing')
        .update({
          display_name: editForm.display_name,
          price: editForm.price,
          billing_cycle: editForm.billing_cycle,
          features_json: editForm.features_json,
          is_active: editForm.is_active,
          discount_percent: editForm.discount_percent,
          sort_order: editForm.sort_order,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editForm.id);

      if (error) throw error;

      alert('Plan updated successfully!');
      setEditing(null);
      setEditForm({});
      await loadPlans();
    } catch (error) {
      console.error('Error updating plan:', error);
      alert('Failed to update plan');
    }
  }

  async function createPlan() {
    if (!editForm.plan_name || !editForm.display_name || !editForm.price) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const { error } = await supabase.from('ml_bot_pricing').insert({
        plan_name: editForm.plan_name,
        display_name: editForm.display_name,
        price: editForm.price,
        billing_cycle: editForm.billing_cycle || 'month',
        features_json: editForm.features_json || [],
        is_active: editForm.is_active !== false,
        discount_percent: editForm.discount_percent || 0,
        sort_order: editForm.sort_order || plans.length + 1,
      });

      if (error) throw error;

      alert('Plan created successfully!');
      setShowNewPlanForm(false);
      setEditForm({});
      await loadPlans();
    } catch (error: any) {
      console.error('Error creating plan:', error);
      if (error.code === '23505') {
        alert('Plan name already exists!');
      } else {
        alert('Failed to create plan');
      }
    }
  }

  async function toggleActive(planId: string, currentStatus: boolean) {
    try {
      const { error } = await supabase
        .from('ml_bot_pricing')
        .update({ is_active: !currentStatus })
        .eq('id', planId);

      if (error) throw error;
      await loadPlans();
    } catch (error) {
      console.error('Error toggling status:', error);
      alert('Failed to update status');
    }
  }

  async function deletePlan(planId: string) {
    const confirm = window.confirm(
      'Are you sure you want to delete this plan? This action cannot be undone.'
    );
    if (!confirm) return;

    try {
      const { error } = await supabase.from('ml_bot_pricing').delete().eq('id', planId);

      if (error) throw error;
      await loadPlans();
    } catch (error) {
      console.error('Error deleting plan:', error);
      alert('Failed to delete plan');
    }
  }

  function addFeature() {
    const feature = prompt('Enter new feature:');
    if (!feature) return;

    setEditForm((prev) => ({
      ...prev,
      features_json: [...(prev.features_json || []), feature],
    }));
  }

  function removeFeature(index: number) {
    setEditForm((prev) => ({
      ...prev,
      features_json: (prev.features_json || []).filter((_, i) => i !== index),
    }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading pricing plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <DollarSign className="w-8 h-8 text-green-600" />
            Pricing Management
          </h2>
          <p className="text-gray-600 mt-1">Manage ML Bot subscription pricing and features</p>
        </div>
        <button
          onClick={() => setShowNewPlanForm(true)}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add New Plan
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Pricing Tips</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Monthly plans are best for trying out the service</li>
              <li>Yearly plans should offer 15-20% discount</li>
              <li>Lifetime plans are typically 3-5x yearly price</li>
              <li>Inactive plans are hidden from users but not deleted</li>
            </ul>
          </div>
        </div>
      </div>

      {showNewPlanForm && (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Create New Plan</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Plan Name (slug)</label>
              <input
                type="text"
                value={editForm.plan_name || ''}
                onChange={(e) => setEditForm({ ...editForm, plan_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="e.g., monthly"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Display Name</label>
              <input
                type="text"
                value={editForm.display_name || ''}
                onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="e.g., Monthly Pro"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Price (USD)</label>
              <input
                type="number"
                value={editForm.price || ''}
                onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="79"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Billing Cycle</label>
              <select
                value={editForm.billing_cycle || 'month'}
                onChange={(e) =>
                  setEditForm({ ...editForm, billing_cycle: e.target.value as any })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="month">Monthly</option>
                <option value="year">Yearly</option>
                <option value="once">One-time (Lifetime)</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setShowNewPlanForm(false);
                setEditForm({});
              }}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              onClick={createPlan}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
            >
              Create Plan
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isEditing = editing === plan.id;
          const currentForm = isEditing ? editForm : plan;

          return (
            <div
              key={plan.id}
              className={`bg-white rounded-xl shadow-sm border-2 ${
                plan.is_active ? 'border-blue-500' : 'border-gray-200'
              } p-6 relative`}
            >
              {!plan.is_active && (
                <div className="absolute top-3 right-3 bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium">
                  Inactive
                </div>
              )}

              <div className="mb-4">
                {isEditing ? (
                  <input
                    type="text"
                    value={currentForm.display_name || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, display_name: e.target.value })
                    }
                    className="w-full text-xl font-bold text-gray-900 border border-gray-300 rounded px-2 py-1"
                  />
                ) : (
                  <h3 className="text-xl font-bold text-gray-900">{plan.display_name}</h3>
                )}
              </div>

              <div className="mb-4">
                {isEditing ? (
                  <input
                    type="number"
                    value={currentForm.price || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, price: parseFloat(e.target.value) })
                    }
                    className="text-4xl font-bold text-gray-900 border border-gray-300 rounded px-2 py-1 w-full"
                  />
                ) : (
                  <div className="text-4xl font-bold text-gray-900">${plan.price}</div>
                )}
                <div className="text-sm text-gray-600 mt-1">
                  {plan.billing_cycle === 'once'
                    ? 'One-time payment'
                    : `per ${plan.billing_cycle}`}
                </div>
                {plan.discount_percent > 0 && (
                  <div className="mt-2">
                    <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded">
                      Save {plan.discount_percent}%
                    </span>
                  </div>
                )}
              </div>

              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Features:</h4>
                <ul className="space-y-2">
                  {(currentForm.features_json || []).map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                      <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="flex-1">{feature}</span>
                      {isEditing && (
                        <button
                          onClick={() => removeFeature(idx)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {isEditing && (
                  <button
                    onClick={() => addFeature()}
                    className="mt-2 text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Add Feature
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                {isEditing ? (
                  <>
                    <button
                      onClick={savePlan}
                      className="flex-1 px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition flex items-center justify-center gap-1"
                    >
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => startEdit(plan)}
                      className="flex-1 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-1"
                    >
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      onClick={() => toggleActive(plan.id, plan.is_active)}
                      className={`px-3 py-2 rounded-lg transition ${
                        plan.is_active
                          ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                    >
                      {plan.is_active ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => deletePlan(plan.id)}
                      className="px-3 py-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No pricing plans yet. Create your first plan!</p>
        </div>
      )}
    </div>
  );
}
