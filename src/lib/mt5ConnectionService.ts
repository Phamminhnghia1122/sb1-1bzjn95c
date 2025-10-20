import { supabase } from './supabase';
import { connectionMonitor } from './connectionMonitor';

export interface MT5ConnectionResult {
  success: boolean;
  message: string;
  balance?: number;
  equity?: number;
  margin?: number;
  freeMargin?: number;
  marginLevel?: number;
}

export interface MT5AccountInfo {
  login: string;
  password: string;
  server: string;
  accountType: 'demo' | 'live';
}

export const mt5ConnectionService = {
  async testConnection(accountInfo: MT5AccountInfo): Promise<MT5ConnectionResult> {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mt5-connect`;

      const headers = {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'test_connection',
          login: accountInfo.login,
          password: accountInfo.password,
          server: accountInfo.server,
          accountType: accountInfo.accountType,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to connect to MT5 server');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('MT5 connection test failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },

  async syncAccountBalance(accountId: string): Promise<MT5ConnectionResult> {
    try {
      const { data: account } = await supabase
        .from('mt5_accounts')
        .select('*')
        .eq('id', accountId)
        .maybeSingle();

      if (!account) {
        return {
          success: false,
          message: 'Account not found',
        };
      }

      const decryptedPassword = atob(account.encrypted_password);

      const result = await this.testConnection({
        login: account.login,
        password: decryptedPassword,
        server: account.server,
        accountType: account.account_type,
      });

      if (result.success && result.balance !== undefined) {
        await supabase
          .from('mt5_accounts')
          .update({
            balance: result.balance,
            equity: result.equity || 0,
            margin: result.margin || 0,
            free_margin: result.freeMargin || 0,
            margin_level: result.marginLevel || 0,
            is_connected: true,
            last_sync_at: new Date().toISOString(),
          })
          .eq('id', accountId);
      } else {
        await supabase
          .from('mt5_accounts')
          .update({
            is_connected: false,
          })
          .eq('id', accountId);

        connectionMonitor.addAlert({
          accountId: account.id,
          accountName: account.account_name,
          message: result.message || 'Failed to connect to MT5 server',
          timestamp: new Date(),
        });

        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await connectionMonitor.createAlert(
            user.id,
            accountId,
            `Connection lost for ${account.account_name}: ${result.message}`,
            'error'
          );
        }
      }

      return result;
    } catch (error) {
      console.error('Balance sync failed:', error);

      const { data: account } = await supabase
        .from('mt5_accounts')
        .select('*')
        .eq('id', accountId)
        .maybeSingle();

      if (account) {
        connectionMonitor.addAlert({
          accountId: account.id,
          accountName: account.account_name,
          message: error instanceof Error ? error.message : 'Failed to sync balance',
          timestamp: new Date(),
        });
      }

      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to sync balance',
      };
    }
  },

  async updateConnectionStatus(accountId: string, isConnected: boolean) {
    await supabase
      .from('mt5_accounts')
      .update({
        is_connected: isConnected,
        last_sync_at: isConnected ? new Date().toISOString() : null,
      })
      .eq('id', accountId);
  },
};
