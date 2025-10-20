import { supabase } from './supabase';
import type { Database } from './database.types';

export async function getTrialTimeRemaining(botId: string): Promise<any> {
  const { data, error } = await supabase.rpc('get_trial_time_remaining', {
    p_bot_id: botId,
  });

  if (error) {
    console.error('Error fetching trial time:', error);
    return { has_trial: false };
  }

  return data;
}

export async function switchBotMode(
  botId: string,
  newMode: 'training' | 'testing' | 'live_trading',
  reason?: string
): Promise<boolean> {
  const { error } = await supabase
    .from('bots')
    .update({ bot_mode: newMode })
    .eq('id', botId);

  if (error) {
    console.error('Error switching bot mode:', error);
    return false;
  }

  return true;
}

type MLBotLicense = {
  id: string;
  bot_id: string;
  user_id: string;
  license_type: 'trial' | 'monthly' | 'yearly' | 'lifetime';
  status: 'trial_active' | 'trial_expired' | 'paid_active' | 'paid_expired' | 'cancelled';
  trial_first_win_completed: boolean;
  trial_winning_trade_id: string | null;
  trial_completed_at: string | null;
  payment_required: boolean;
  paid_at: string | null;
  expires_at: string | null;
  price_paid: number | null;
  payment_method: string | null;
  auto_renew: boolean;
  created_at: string;
  updated_at: string;
};

type PricingPlan = {
  id: string;
  plan_name: string;
  display_name: string;
  price: number;
  billing_cycle: 'month' | 'year' | 'once';
  features_json: string[];
  is_active: boolean;
  discount_percent: number;
  sort_order: number;
};

export async function getMLBotLicense(botId: string): Promise<MLBotLicense | null> {
  const { data, error } = await supabase
    .from('ml_bot_licenses')
    .select('*')
    .eq('bot_id', botId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching ML bot license:', error);
    return null;
  }

  return data;
}

export async function checkMLBotAccess(botId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('check_ml_bot_access', {
    p_bot_id: botId,
  });

  if (error) {
    console.error('Error checking ML bot access:', error);
    return false;
  }

  return data === true;
}

export async function getPricingPlans(): Promise<PricingPlan[]> {
  const { data, error } = await supabase
    .from('ml_bot_pricing')
    .select('*')
    .eq('is_active', true)
    .order('sort_order');

  if (error) {
    console.error('Error fetching pricing plans:', error);
    return [];
  }

  return data || [];
}

export async function upgradeLicense(
  licenseId: string,
  planName: string,
  price: number,
  paymentMethod: string
): Promise<boolean> {
  const expiresAt =
    planName === 'monthly'
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : planName === 'yearly'
      ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const { error } = await supabase
    .from('ml_bot_licenses')
    .update({
      license_type: planName as 'monthly' | 'yearly' | 'lifetime',
      status: 'paid_active',
      payment_required: false,
      paid_at: new Date().toISOString(),
      expires_at: expiresAt,
      price_paid: price,
      payment_method: paymentMethod,
      updated_at: new Date().toISOString(),
    })
    .eq('id', licenseId);

  if (error) {
    console.error('Error upgrading license:', error);
    return false;
  }

  return true;
}

export async function activateBotAfterPayment(botId: string): Promise<boolean> {
  const { error } = await supabase
    .from('bots')
    .update({ status: 'active' })
    .eq('id', botId);

  if (error) {
    console.error('Error activating bot:', error);
    return false;
  }

  return true;
}

export async function logMLBotUsage(
  botId: string,
  userId: string,
  action: string,
  details: Record<string, any> = {}
): Promise<void> {
  await supabase.from('ml_bot_usage_logs').insert({
    bot_id: botId,
    user_id: userId,
    action,
    details_json: details,
  });
}

export async function getUserLicenses(userId: string): Promise<MLBotLicense[]> {
  const { data, error } = await supabase
    .from('ml_bot_licenses')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user licenses:', error);
    return [];
  }

  return data || [];
}

export async function cancelSubscription(licenseId: string): Promise<boolean> {
  const { error } = await supabase
    .from('ml_bot_licenses')
    .update({
      status: 'cancelled',
      auto_renew: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', licenseId);

  if (error) {
    console.error('Error cancelling subscription:', error);
    return false;
  }

  return true;
}

export async function createPaymentRecord(
  userId: string,
  licenseId: string,
  amount: number,
  paymentMethod: string,
  paymentProviderId: string
): Promise<boolean> {
  const { error } = await supabase.from('ml_bot_payments').insert({
    user_id: userId,
    license_id: licenseId,
    amount,
    currency: 'USD',
    payment_method: paymentMethod,
    payment_provider_id: paymentProviderId,
    status: 'completed',
    payment_date: new Date().toISOString(),
  });

  if (error) {
    console.error('Error creating payment record:', error);
    return false;
  }

  return true;
}

export function getLicenseStatusInfo(license: MLBotLicense | null, botMode: string = 'training') {
  if (botMode === 'training' || botMode === 'testing') {
    return {
      canTrade: true,
      statusText: botMode === 'training' ? 'Training Mode (Free)' : 'Testing Mode (Free)',
      statusColor: 'blue',
      showUpgrade: false,
      isFreeMode: true,
    };
  }

  if (!license) {
    return {
      canTrade: false,
      statusText: 'No License',
      statusColor: 'gray',
      showUpgrade: true,
      isFreeMode: false,
    };
  }

  switch (license.status) {
    case 'trial_active': {
      const trialExpires = license.trial_expires_at ? new Date(license.trial_expires_at) : null;
      const now = new Date();
      const isExpired = trialExpires && trialExpires < now;

      if (isExpired) {
        return {
          canTrade: false,
          statusText: 'Trial Expired - Upgrade Required',
          statusColor: 'amber',
          showUpgrade: true,
          isFreeMode: false,
        };
      }

      const hoursRemaining = trialExpires
        ? Math.floor((trialExpires.getTime() - now.getTime()) / (1000 * 60 * 60))
        : 0;
      const daysRemaining = Math.floor(hoursRemaining / 24);

      return {
        canTrade: true,
        statusText: `Trial Active (${daysRemaining}d ${hoursRemaining % 24}h left)`,
        statusColor: hoursRemaining < 24 ? 'amber' : 'blue',
        showUpgrade: hoursRemaining < 24,
        trialExpires: license.trial_expires_at,
        hoursRemaining,
        daysRemaining,
        isFreeMode: false,
      };
    }
    case 'trial_expired':
      return {
        canTrade: false,
        statusText: 'Trial Expired - Upgrade Required',
        statusColor: 'amber',
        showUpgrade: true,
        isFreeMode: false,
      };
    case 'paid_active':
      return {
        canTrade: true,
        statusText: `Active ${license.license_type === 'lifetime' ? 'Lifetime' : license.license_type.charAt(0).toUpperCase() + license.license_type.slice(1)}`,
        statusColor: 'green',
        showUpgrade: false,
        expiresAt: license.expires_at,
        isFreeMode: false,
      };
    case 'paid_expired':
      return {
        canTrade: false,
        statusText: 'Expired - Renew to Continue',
        statusColor: 'red',
        showUpgrade: true,
        isFreeMode: false,
      };
    case 'cancelled':
      return {
        canTrade: false,
        statusText: 'Cancelled',
        statusColor: 'gray',
        showUpgrade: true,
        isFreeMode: false,
      };
    default:
      return {
        canTrade: false,
        statusText: 'Unknown Status',
        statusColor: 'gray',
        showUpgrade: true,
        isFreeMode: false,
      };
  }
}
