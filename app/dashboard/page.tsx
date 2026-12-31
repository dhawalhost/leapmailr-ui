'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Alerts } from '@/components/alerts';
import { EmailTable, type EmailRow } from '@/components/email-table';
import { Loading, Segmented } from '@/components/page';
import { lastDays, RelayBoard, relayHeadline } from '@/components/relay-board';
import { SetupChecklist } from '@/components/setup-checklist';
import { Button } from '@/components/ui/button';
import { analyticsAPI, emailAPI, getAPIErrorMessage } from '@/lib/api';
import { useAttention } from '@/lib/attention';
import { percent, periods, type Overview } from '@/lib/overview';

export default function OverviewPage() {
  const [days, setDays] = useState(30);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [latest, setLatest] = useState<EmailRow[]>([]);
  const [failed, setFailed] = useState<EmailRow[]>([]);
  const [error, setError] = useState('');
  const account = useAttention((state) => state.account);

  const load = useCallback(async () => {
    try {
      const [o, recent, bad, bounced] = await Promise.all([
        analyticsAPI.getOverview(days),
        emailAPI.history({ limit: 6 }),
        emailAPI.history({ limit: 4, status: 'failed' }),
        emailAPI.history({ limit: 4, status: 'bounced' }),
      ]);
      setOverview(o.data.data);
      setLatest(recent.data.data ?? []);
      setFailed([...(bad.data.data ?? []), ...(bounced.data.data ?? [])]
        .sort((a: EmailRow, b: EmailRow) => b.created_at.localeCompare(a.created_at)).slice(0, 4));
      setError('');
    } catch (err) {
      setError(getAPIErrorMessage(err, 'The overview could not be loaded.'));
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div role="alert" className="py-24 text-center">
        <p className="mb-4">{error}</p>
        <Button variant="outline" onClick={load}>Try again</Button>
      </div>
    );
  }
  if (!overview) return <Loading label="Loading overview" />;

  const { totals, providers, rerouted, setup } = overview;
  const figures = [
    ['Sent', totals.sent.toLocaleString(), ''],
    ['Opened', percent(totals.opened, totals.sent), ''],
    ['Not delivered', totals.failed.toLocaleString(), totals.failed ? 'text-destructive' : ''],
    ['Waiting to send', totals.waiting.toLocaleString(), ''],
    ...(account?.limit ? [['Limit for 24 hours', `${account.used.toLocaleString()} of ${account.limit.toLocaleString()}`, account.used >= account.limit ? 'text-destructive' : '']] : []),
  ];

  return (
    <>
    <Alerts />
    <div className="space-y-10">
      <SetupChecklist setup={setup} />

      {(setup.sent || totals.total > 0) && <section>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <h1 className="max-w-[40ch] text-balance text-2xl font-semibold leading-tight sm:text-3xl">
            {relayHeadline(totals.sent, totals.failed, rerouted, providers)}
          </h1>
          <Segmented label="Period" value={days} options={periods} onChange={setDays} />
        </div>
        {providers.length > 0 && <RelayBoard providers={providers} days={lastDays(overview.days)} />}
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:gap-12">
          {figures.map(([label, value, color]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className={`text-2xl font-semibold tabular-nums ${color}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </section>}

      {failed.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Needs a look</h2>
          <EmailTable emails={failed} reason />
        </section>
      )}

      {latest.length > 0 && <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold">Latest emails</h2>
          <Link href="/dashboard/emails" className="rounded text-[15px] font-medium text-primary hover:underline">All emails</Link>
        </div>
        <EmailTable emails={latest} />
      </section>}
    </div>
    </>
  );
}
