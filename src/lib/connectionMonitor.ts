import { supabase } from './supabase';

export interface ConnectionAlert {
  accountId: string;
  accountName: string;
  message: string;
  timestamp: Date;
}

export class ConnectionMonitor {
  private static instance: ConnectionMonitor;
  private connectionAlerts: ConnectionAlert[] = [];
  private listeners: Array<(alerts: ConnectionAlert[]) => void> = [];

  private constructor() {}

  static getInstance(): ConnectionMonitor {
    if (!ConnectionMonitor.instance) {
      ConnectionMonitor.instance = new ConnectionMonitor();
    }
    return ConnectionMonitor.instance;
  }

  addAlert(alert: ConnectionAlert) {
    this.connectionAlerts.unshift(alert);

    if (this.connectionAlerts.length > 50) {
      this.connectionAlerts = this.connectionAlerts.slice(0, 50);
    }

    this.notifyListeners();
  }

  async createAlert(userId: string, accountId: string, message: string, severity: 'info' | 'warning' | 'error') {
    try {
      await supabase.from('alerts').insert({
        user_id: userId,
        alert_type: 'connection_lost',
        title: 'MT5 Connection Alert',
        message,
        severity,
        is_read: false,
      });
    } catch (error) {
      console.error('Failed to create alert:', error);
    }
  }

  getAlerts(): ConnectionAlert[] {
    return [...this.connectionAlerts];
  }

  clearAlerts() {
    this.connectionAlerts = [];
    this.notifyListeners();
  }

  subscribe(listener: (alerts: ConnectionAlert[]) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.getAlerts()));
  }

  async checkConnectionHealth(accountId: string): Promise<{
    isHealthy: boolean;
    lastSync: Date | null;
    message: string;
  }> {
    try {
      const { data: account } = await supabase
        .from('mt5_accounts')
        .select('*')
        .eq('id', accountId)
        .maybeSingle();

      if (!account) {
        return {
          isHealthy: false,
          lastSync: null,
          message: 'Account not found',
        };
      }

      const lastSync = account.last_sync_at ? new Date(account.last_sync_at) : null;
      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

      if (!lastSync || lastSync < fiveMinutesAgo) {
        return {
          isHealthy: false,
          lastSync,
          message: 'Connection appears stale or inactive',
        };
      }

      return {
        isHealthy: account.is_connected,
        lastSync,
        message: account.is_connected ? 'Connection healthy' : 'Disconnected',
      };
    } catch (error) {
      return {
        isHealthy: false,
        lastSync: null,
        message: 'Failed to check connection health',
      };
    }
  }
}

export const connectionMonitor = ConnectionMonitor.getInstance();
