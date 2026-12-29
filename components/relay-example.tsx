'use client';

import { type ProviderCounts, RelayBoard } from '@/components/relay-board';
import { useHydrated } from '@/hooks/use-hydrated';

const sent = [31, 42, 45, 33, 42, 51, 44, 44, 54, 42, 44, 43, 61, 40, 51, 37, 52, 54, 37, 40, 44, 50, 50, 52, 64, 55, 38, 21, 69, 57];
const moved: Record<number, number> = { 26: 29, 27: 43 };
const days = sent.map((_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);

const lane = (name: string, failover_priority: number, daily: ProviderCounts['daily']): ProviderCounts => ({
  service_id: name, name, failover_priority, is_default: failover_priority === 0, status: 'active', daily,
  sent: daily.reduce((n, d) => n + d.sent, 0),
  problems: daily.reduce((n, d) => n + d.problems, 0),
});

const providers = [
  lane('Amazon SES', 0, days.map((day, i) => ({ day, sent: sent[i], problems: moved[i] ?? 0 }))),
  lane('Postmark', 1, days.map((day, i) => ({ day, sent: moved[i] ?? 0, problems: 0 }))),
  lane('Zoho', 2, []),
];

/** The dashboard's own board with sample numbers. Dates use the visitor's language, so it waits for the browser. */
export function RelayExample() {
  return <div className="min-h-[22rem]">{useHydrated() && <RelayBoard providers={providers} days={days} />}</div>;
}
