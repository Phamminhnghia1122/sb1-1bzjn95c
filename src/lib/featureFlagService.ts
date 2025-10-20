import { supabase } from './supabase';

interface SystemSettings {
  ml_bot_enabled: boolean;
  beta_testing_enabled: boolean;
  ml_bot_quality_thresholds: {
    min_win_rate: number;
    min_sharpe_ratio: number;
    max_drawdown: number;
    min_profit_factor: number;
    min_backtest_trades: number;
    min_data_years: number;
  };
  ml_bot_max_per_user: {
    free: number;
    pro: number;
    enterprise: number;
  };
  ml_bot_launch_message: {
    vi: string;
    en: string;
  };
}

let cachedSettings: SystemSettings | null = null;
let lastFetch: number = 0;
const CACHE_DURATION = 60000;

export async function getSystemSettings(): Promise<SystemSettings> {
  const now = Date.now();

  if (cachedSettings && (now - lastFetch) < CACHE_DURATION) {
    return cachedSettings;
  }

  const { data, error } = await supabase
    .from('system_settings')
    .select('key, value');

  if (error) {
    console.error('Error fetching system settings:', error);
    return getDefaultSettings();
  }

  const settings: any = {};
  data?.forEach((setting) => {
    settings[setting.key] = setting.value;
  });

  cachedSettings = settings as SystemSettings;
  lastFetch = now;

  return cachedSettings;
}

function getDefaultSettings(): SystemSettings {
  return {
    ml_bot_enabled: true,
    beta_testing_enabled: true,
    ml_bot_quality_thresholds: {
      min_win_rate: 65,
      min_sharpe_ratio: 1.5,
      max_drawdown: 15,
      min_profit_factor: 2.0,
      min_backtest_trades: 1000,
      min_data_years: 2,
    },
    ml_bot_max_per_user: {
      free: 5,
      pro: 10,
      enterprise: 50,
    },
    ml_bot_launch_message: {
      vi: 'Đang nâng cấp hệ thống ML để đảm bảo hiệu suất tốt nhất. Sắp ra mắt!',
      en: 'ML system is being upgraded to ensure best performance. Coming soon!',
    },
  };
}

export async function checkMLBotAccess(userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('check_ml_bot_access_for_user', {
    p_user_id: userId,
  });

  if (error) {
    console.error('Error checking ML bot access:', error);
    return false;
  }

  return data === true;
}

export async function updateSystemSetting(
  key: string,
  value: any,
  userId: string
): Promise<boolean> {
  const { error } = await supabase
    .from('system_settings')
    .update({
      value: value,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq('key', key);

  if (error) {
    console.error('Error updating system setting:', error);
    return false;
  }

  cachedSettings = null;
  return true;
}

export async function getMLBotLaunchMessage(language: 'vi' | 'en' = 'vi'): Promise<string> {
  const settings = await getSystemSettings();
  return settings.ml_bot_launch_message[language];
}

export async function getMLBotMaxCount(tier: 'free' | 'pro' | 'enterprise'): Promise<number> {
  const settings = await getSystemSettings();
  return settings.ml_bot_max_per_user[tier];
}

export async function getUserMLBotCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('bots')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_ml_powered', true);

  if (error) {
    console.error('Error counting user ML bots:', error);
    return 0;
  }

  return count || 0;
}

export async function canCreateMLBot(userId: string, userTier: string): Promise<{
  allowed: boolean;
  reason?: string;
}> {
  // ML Bot now available for all users with training mode (free)
  // Always allow creation since training is free
  return { allowed: true };
}

export function clearSettingsCache(): void {
  cachedSettings = null;
  lastFetch = 0;
}
