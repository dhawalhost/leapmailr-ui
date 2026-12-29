import type { ProviderCounts } from '@/components/relay-board';
import type { SetupSteps } from '@/components/setup-checklist';

export interface Counts {
  total: number;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  failed: number;
  waiting: number;
}

export interface Overview {
  days: number;
  totals: Counts;
  daily: (Counts & { day: string })[];
  rerouted: number;
  providers: ProviderCounts[];
  templates: { template_id: string; name: string; sent: number; opened: number; clicked: number }[];
  setup: SetupSteps;
}

export const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '0%');

export const periods = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
];
