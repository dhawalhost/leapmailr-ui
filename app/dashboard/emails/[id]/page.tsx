'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { EmailStatus, type Attempt } from '@/components/email-status';
import { Empty, Loading } from '@/components/page';
import { Button } from '@/components/ui/button';
import { analyticsAPI, emailAPI } from '@/lib/api';

interface Email {
  id: string;
  to_email: string;
  to_name?: string;
  from_email: string;
  from_name?: string;
  subject: string;
  status: string;
  created_at: string;
  delivered_at?: string;
  opened_at?: string;
  clicked_at?: string;
  scheduled_at?: string;
  error_message?: string;
  message_id?: string;
  attempts?: Attempt[];
}

interface Tracking {
  total_opens: number;
  total_clicks: number;
  device_breakdown?: Record<string, number>;
  email_client_breakdown?: Record<string, number>;
  top_links?: { link_url: string; total_clicks: number }[];
}

const notes: Record<string, string> = {
  retrying: 'No provider could take this email yet. LeapMailr keeps trying for about 5 hours.',
  unconfirmed: 'The connection dropped before the provider confirmed. It may have been delivered, so it was not sent again.',
};

const outcomes: Record<string, string> = {
  sent: 'accepted it',
  provider_error: 'could not take it',
  skipped: 'was passed over',
  rejected: 'refused it',
  unconfirmed: 'did not confirm',
};

const when = (value: string) => new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });

function journey(email: Email) {
  const attempts = email.attempts ?? [];
  const stops: { at: string; title: string; detail?: string; dot: string }[] = [{ at: email.created_at, title: 'Received by LeapMailr', dot: 'border-input bg-card' }];
  if (email.scheduled_at) stops.push({ at: email.scheduled_at, title: 'Scheduled send time', dot: 'border-input bg-card' });
  attempts.forEach((a, i) => {
    const backup = a.outcome === 'sent' && attempts.slice(0, i).some((p) => p.service_name !== a.service_name);
    stops.push({
      at: a.created_at,
      title: `${a.service_name} ${outcomes[a.outcome] ?? a.outcome}${backup ? ' as backup' : ''}`,
      detail: a.error || (a.outcome === 'sent' ? `Took ${(a.duration_ms / 1000).toFixed(1)} s` : undefined),
      dot: a.outcome === 'sent' ? (backup ? 'border-relay bg-relay' : 'border-primary bg-primary') : a.outcome === 'unconfirmed' ? 'border-relay bg-card' : 'border-destructive bg-card',
    });
  });
  const done = 'border-primary bg-primary';
  if (email.delivered_at) stops.push({ at: email.delivered_at, title: 'Delivered to the inbox provider', dot: done });
  if (email.opened_at) stops.push({ at: email.opened_at, title: 'First opened', dot: done });
  if (email.clicked_at) stops.push({ at: email.clicked_at, title: 'First link clicked', dot: done });
  return stops.sort((a, b) => a.at.localeCompare(b.at));
}

export default function EmailPage() {
  const { id } = useParams<{ id: string }>();
  const [email, setEmail] = useState<Email | null>();
  const [tracking, setTracking] = useState<Tracking | null>(null);

  const load = useCallback(async () => {
    const [status, analytics] = await Promise.allSettled([emailAPI.getStatus(id), analyticsAPI.getEmailAnalytics(id)]);
    setEmail(status.status === 'fulfilled' ? status.value.data.data : null);
    setTracking(analytics.status === 'fulfilled' ? analytics.value.data.data : null);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async () => {
    try {
      await emailAPI.cancel(id);
    } catch {
      // It was picked up in the meantime; reloading shows the current status.
    }
    await load();
  };

  if (email === undefined) return <Loading label="Loading email" />;
  if (email === null) {
    return <Empty title="Email not found"><Button asChild variant="outline"><Link href="/dashboard/emails">Back to emails</Link></Button></Empty>;
  }

  const details = [
    ['To', email.to_name ? `${email.to_name} <${email.to_email}>` : email.to_email],
    ['From', email.from_name ? `${email.from_name} <${email.from_email}>` : email.from_email],
    ['Message ID', email.message_id],
  ].filter((d): d is [string, string] => Boolean(d[1]));
  const breakdown = [...Object.entries(tracking?.device_breakdown ?? {}), ...Object.entries(tracking?.email_client_breakdown ?? {})];
  const canCancel = ['queued', 'scheduled', 'retrying'].includes(email.status);

  return (
    <>
      <Link href="/dashboard/emails" className="mb-4 inline-flex items-center gap-1 rounded text-[15px] text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" aria-hidden />Emails</Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold leading-tight">{email.subject || 'No subject'}</h1>
          <p className="mt-2 text-[15px]"><EmailStatus status={email.status} /></p>
          {notes[email.status] && <p className="mt-1 max-w-[60ch] text-muted-foreground">{notes[email.status]}</p>}
        </div>
        {canCancel && <Button variant="outline" onClick={cancel}>Cancel this email</Button>}
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <section>
          <h2 className="mb-4 text-lg font-semibold">Route</h2>
          <ol>
            {journey(email).map((stop, i, all) => (
              <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
                {i < all.length - 1 && <span aria-hidden className="absolute bottom-0 left-[7px] top-5 w-0.5 bg-border" />}
                <span aria-hidden className={`relative mt-1 h-4 w-4 shrink-0 rounded-full border-[3px] ${stop.dot}`} />
                <div className="min-w-0 flex-1 sm:flex sm:justify-between sm:gap-6">
                  <div className="min-w-0">
                    <p className="font-medium">{stop.title}</p>
                    {stop.detail && <p className="break-words text-[15px] text-muted-foreground">{stop.detail}</p>}
                  </div>
                  <time dateTime={stop.at} className="shrink-0 font-narrow text-[15px] tabular-nums text-muted-foreground">{when(stop.at)}</time>
                </div>
              </li>
            ))}
          </ol>
          {email.error_message && (email.attempts ?? []).every((a) => a.error !== email.error_message) && (
            <p className="mt-6 rounded-lg bg-destructive/10 px-4 py-3 text-[15px] text-destructive">{email.error_message}</p>
          )}
        </section>

        <aside className="space-y-8 lg:border-l lg:pl-8">
          <dl className="space-y-4 text-[15px]">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <section className="text-[15px]">
            <h2 className="mb-2 font-semibold">Opens and clicks</h2>
            {tracking ? (
              <>
                <p>{tracking.total_opens.toLocaleString()} {tracking.total_opens === 1 ? 'open' : 'opens'}, {tracking.total_clicks.toLocaleString()} {tracking.total_clicks === 1 ? 'click' : 'clicks'}</p>
                {breakdown.length > 0 && <p className="mt-1 text-muted-foreground">{breakdown.map(([name, n]) => `${name} ${n}`).join(', ')}</p>}
                {(tracking.top_links ?? []).map((link) => (
                  <p key={link.link_url} className="mt-2 flex justify-between gap-4"><span className="truncate text-muted-foreground">{link.link_url}</span><span className="tabular-nums">{link.total_clicks}</span></p>
                ))}
              </>
            ) : <p className="text-muted-foreground">This email was not tracked.</p>}
          </section>
        </aside>
      </div>
    </>
  );
}
