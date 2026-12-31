import { create } from 'zustand';
import { api } from '@/lib/api';

export interface Alert {
  id: string;
  kind: 'provider' | 'form' | 'forward' | 'sender' | 'account';
  target_id: string;
  title: string;
  message: string;
  created_at: string;
}

/** What the account may send. A limit of 0 means there is none. */
export interface Allowance {
  limit: number;
  used: number;
  paused: boolean;
}

interface Attention {
  alerts: Alert[];
  unread: number;
  /** Null until the first answer. */
  email: boolean | null;
  account: Allowance | null;
  /** This person runs the server. */
  admin: boolean;
  load: () => Promise<void>;
}

/** Unread messages and open alerts, shared by the menu and the pages. */
export const useAttention = create<Attention>()((set) => ({
  alerts: [],
  unread: 0,
  email: null,
  account: null,
  admin: false,
  load: async () => {
    try {
      const { data } = await api.get('/alerts');
      set({ alerts: data.alerts ?? [], unread: data.unread ?? 0, email: data.email, account: data.account ?? null, admin: Boolean(data.admin) });
    } catch {
      // The pages report their own errors. The menu keeps its last counts.
    }
  },
}));
