import { useEffect, useRef } from 'react';
import { mt5ConnectionService } from '../lib/mt5ConnectionService';

interface UseMT5SyncOptions {
  accountIds: string[];
  enabled: boolean;
  intervalMs?: number;
}

export function useMT5Sync({ accountIds, enabled, intervalMs = 30000 }: UseMT5SyncOptions) {
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || accountIds.length === 0) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const syncAllAccounts = async () => {
      for (const accountId of accountIds) {
        try {
          await mt5ConnectionService.syncAccountBalance(accountId);
        } catch (error) {
          console.error(`Failed to sync account ${accountId}:`, error);
        }
      }
    };

    syncAllAccounts();

    intervalRef.current = window.setInterval(syncAllAccounts, intervalMs);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [accountIds, enabled, intervalMs]);
}
