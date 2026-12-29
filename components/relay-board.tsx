'use client';

import { useState } from 'react';

export interface ProviderCounts {
  service_id: string;
  name: string;
  failover_priority: number;
  is_default: boolean;
  status: string;
  sent: number;
  problems: number;
  daily: { day: string; sent: number; problems: number }[];
}

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const lastDays = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return key(d);
  });

export const dayLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

const role = (p: ProviderCounts) => (p.is_default ? 'Main' : p.failover_priority > 0 ? `Backup ${p.failover_priority}` : 'Not a backup');

/**
 * One lane per provider, in the order they are tried. When a provider fails,
 * that part of its bar is hatched and the same email shows up in a lower lane.
 */
export function RelayBoard({ providers, days }: { providers: ProviderCounts[]; days: string[] }) {
  const [active, setActive] = useState<string | null>(null);
  const lanes = providers.map((p) => ({ ...p, by: new Map(p.daily.map((d) => [d.day, d])) }));
  const max = Math.max(1, ...lanes.flatMap((l) => days.map((d) => (l.by.get(d)?.sent ?? 0) + (l.by.get(d)?.problems ?? 0))));
  const trouble = new Set(days.filter((d) => lanes.some((l) => (l.by.get(d)?.problems ?? 0) > 0)));
  const step = Math.max(1, Math.ceil(days.length / 6));

  const describe = (day: string) => {
    const parts = lanes
      .map((l) => ({ name: l.name, sent: l.by.get(day)?.sent ?? 0, problems: l.by.get(day)?.problems ?? 0 }))
      .filter((l) => l.sent || l.problems)
      .map((l) => `${l.name} sent ${l.sent.toLocaleString()}${l.problems ? ` and failed on ${l.problems.toLocaleString()}` : ''}`);
    return `${dayLabel(day)}: ${parts.length ? parts.join('. ') : 'nothing sent'}`;
  };

  return (
    <figure className="rounded-xl border bg-card p-5" aria-label="Emails carried by each provider, by day">
      <div className="relative" onMouseLeave={() => setActive(null)}>
        <div className="space-y-3">
          {lanes.map((lane) => {
            const lead = lane.is_default;
            return (
              <div key={lane.service_id} className="gap-4 sm:grid sm:grid-cols-[9.5rem_1fr]">
                <div className="mb-1 flex items-baseline justify-between gap-2 sm:mb-0 sm:block sm:self-end sm:pb-1">
                  <p className="truncate font-semibold leading-tight">{lane.name}</p>
                  <p className="font-narrow text-sm text-muted-foreground">
                    {role(lane)}, {lane.sent > 0 ? `${lane.sent.toLocaleString()} sent` : 'standing by'}
                  </p>
                </div>
                <div className={`flex items-end border-b ${lead ? 'h-24' : 'h-14'} ${lane.sent || lane.problems ? 'border-input' : 'border-dashed border-input'}`} aria-hidden>
                  {days.map((day) => {
                    const d = lane.by.get(day);
                    const pct = (n = 0) => (n > 0 ? `max(3px, ${(n / max) * 100}%)` : '0');
                    return (
                      <div
                        key={day}
                        onMouseEnter={() => setActive(day)}
                        className={`flex h-full flex-1 flex-col justify-end px-px sm:px-[1.5px] ${active === day ? 'bg-muted' : trouble.has(day) ? 'bg-relay/10' : ''}`}
                      >
                        <div className="lane-break rounded-t-sm" style={{ height: pct(d?.problems) }} />
                        <div className={`${d?.problems ? '' : 'rounded-t-sm'} ${lead ? 'bg-primary' : 'bg-relay'}`} style={{ height: pct(d?.sent) }} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 sm:ml-[10.5rem]" aria-hidden>
          <div className="flex font-narrow text-sm text-muted-foreground">
            {days.map((day, i) => (
              <span key={day} className="w-0 flex-1 whitespace-nowrap">{i % step === 0 && i < days.length - 2 ? dayLabel(day) : ''}</span>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t pt-3 text-sm text-muted-foreground">
        {active ? (
          <span className="text-foreground">{describe(active)}</span>
        ) : (
          <>
            <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-primary" />Main provider</span>
            <span className="flex items-center gap-2"><i className="lane-break h-3 w-3 rounded-sm" />Failed and moved on</span>
            <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-relay" />Sent by a backup</span>
          </>
        )}
      </figcaption>
      <ul className="sr-only">
        {days.filter((d) => trouble.has(d)).map((d) => <li key={d}>{describe(d)}</li>)}
      </ul>
    </figure>
  );
}

const range = (days: string[]) => (days.length === 1 ? `on ${dayLabel(days[0])}` : `between ${dayLabel(days[0])} and ${dayLabel(days[days.length - 1])}`);

/** One sentence that says how delivery went. */
export function relayHeadline(sent: number, failed: number, rerouted: number, providers: ProviderCounts[]) {
  if (sent === 0 && failed === 0) return 'Nothing sent in this period';
  const failing = providers.filter((p) => p.problems > 0).sort((a, b) => b.problems - a.problems)[0];
  const cover = providers.filter((p) => p !== failing && p.sent > 0 && !p.is_default).sort((a, b) => b.sent - a.sent)[0];
  if (rerouted > 0 && failing && cover) {
    const days = failing.daily.filter((d) => d.problems > 0).map((d) => d.day);
    return `${cover.name} stepped in for ${rerouted.toLocaleString()} ${rerouted === 1 ? 'email' : 'emails'} when ${failing.name} failed ${range(days)}`;
  }
  if (sent === 0) return `${failed.toLocaleString()} ${failed === 1 ? 'email' : 'emails'} did not go out`;
  if (failed > 0) return `${sent.toLocaleString()} ${sent === 1 ? 'email' : 'emails'} went out and ${failed.toLocaleString()} did not`;
  return sent === 1 ? 'Your email went out' : `All ${sent.toLocaleString()} emails went out`;
}
