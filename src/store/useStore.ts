import { create } from 'zustand';
import type { Database } from '../lib/database.types';

type Bot = Database['public']['Tables']['bots']['Row'];
type MT5Account = Database['public']['Tables']['mt5_accounts']['Row'];
type Trade = Database['public']['Tables']['trades']['Row'];
type Alert = Database['public']['Tables']['alerts']['Row'];

interface AppState {
  bots: Bot[];
  mt5Accounts: MT5Account[];
  trades: Trade[];
  alerts: Alert[];
  setBots: (bots: Bot[]) => void;
  setMT5Accounts: (accounts: MT5Account[]) => void;
  setTrades: (trades: Trade[]) => void;
  setAlerts: (alerts: Alert[]) => void;
  addBot: (bot: Bot) => void;
  updateBot: (id: string, updates: Partial<Bot>) => void;
  deleteBot: (id: string) => void;
  addTrade: (trade: Trade) => void;
  updateTrade: (id: string, updates: Partial<Trade>) => void;
}

export const useStore = create<AppState>((set) => ({
  bots: [],
  mt5Accounts: [],
  trades: [],
  alerts: [],

  setBots: (bots) => set({ bots }),

  setMT5Accounts: (accounts) => set({ mt5Accounts: accounts }),

  setTrades: (trades) => set({ trades }),

  setAlerts: (alerts) => set({ alerts }),

  addBot: (bot) => set((state) => ({ bots: [...state.bots, bot] })),

  updateBot: (id, updates) => set((state) => ({
    bots: state.bots.map((bot) => (bot.id === id ? { ...bot, ...updates } : bot))
  })),

  deleteBot: (id) => set((state) => ({
    bots: state.bots.filter((bot) => bot.id !== id)
  })),

  addTrade: (trade) => set((state) => ({ trades: [trade, ...state.trades] })),

  updateTrade: (id, updates) => set((state) => ({
    trades: state.trades.map((trade) => (trade.id === id ? { ...trade, ...updates } : trade))
  })),
}));
