export interface Attempt {
  id: string;
  service_name: string;
  attempt: number;
  outcome: string;
  error?: string;
  duration_ms: number;
  created_at: string;
}

const statuses: Record<string, [label: string, dot: string]> = {
  sent: ['Sent', 'bg-primary'],
  delivered: ['Delivered', 'bg-primary'],
  opened: ['Opened', 'bg-primary'],
  clicked: ['Clicked', 'bg-primary'],
  queued: ['Queued', 'bg-relay'],
  scheduled: ['Scheduled', 'bg-relay'],
  sending: ['Sending', 'bg-relay'],
  retrying: ['Retrying', 'bg-relay'],
  unconfirmed: ['Unconfirmed', 'bg-relay'],
  failed: ['Failed', 'bg-destructive'],
  bounced: ['Bounced', 'bg-destructive'],
  canceled: ['Canceled', 'bg-muted-foreground'],
};

export function EmailStatus({ status }: { status: string }) {
  const [label, dot] = statuses[status] ?? [status, 'bg-muted-foreground'];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden className={`h-2 w-2 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

const stop: Record<string, string> = {
  sent: 'border-primary bg-primary',
  unconfirmed: 'border-relay bg-relay',
};

/** The path an email took: one stop per attempt, ending at the provider that settled it. */
export function Route({ attempts, status }: { attempts: Attempt[]; status: string }) {
  const last = attempts.at(-1);
  if (!last) {
    const waiting = ['queued', 'scheduled', 'sending'].includes(status);
    return <span className="text-muted-foreground">{waiting ? 'Not tried yet' : 'Not recorded'}</span>;
  }
  const moved = attempts.some((a) => a.service_name !== last.service_name);
  const label = attempts.map((a) => `${a.service_name}: ${a.outcome === 'sent' ? 'accepted' : a.outcome === 'skipped' ? 'passed over' : 'failed'}`).join(', then ');
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" title={label}>
      <span aria-hidden className="flex items-center">
        {attempts.slice(-4).map((a, i) => (
          <span key={a.id} className="flex items-center">
            {i > 0 && <span className="h-0.5 w-3 bg-relay" />}
            <span className={`h-2.5 w-2.5 rounded-full border-2 ${a.outcome === 'sent' && moved ? 'border-relay bg-relay' : stop[a.outcome] ?? 'border-destructive'}`} />
          </span>
        ))}
      </span>
      <span className="sr-only">{label}</span>
      <span aria-hidden>{last.service_name}</span>
    </span>
  );
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** "16:36" today, "27 Dec, 16:36" before that. */
export function shortTime(value: string) {
  const d = new Date(value);
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return sameDay(d, new Date()) ? time : `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${time}`;
}
