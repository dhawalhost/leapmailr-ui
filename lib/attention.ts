import { create } from 'zustand';
import { api } from '@/lib/api';

export interface Alert {
  id: string;
  kind: 'provider' | 'form' | 'forward' | 'sender';
  target_id: string;
  title: string;
  message: string;
  created_at: string;
}

interface Attention {
  alerts: Alert[];
  unread: number;
  /** Null until the first answer. */
  email: boolean | null;
  load: () => Promise<void>;
}

/** Unread messages and open alerts, shared by the menu and the pages. */
export const useAttention = create<Attention>()((set) => ({
  alerts: [],
  unread: 0,
  email: null,
  load: async () => {
    try {
      const { data } = await api.get('/alerts');
      set({ alerts: data.alerts ?? [], unread: data.unread ?? 0, email: data.email });
    } catch {
      // The pages report their own errors. The menu keeps its last counts.
    }
  },
}));
