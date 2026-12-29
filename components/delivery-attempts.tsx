import { Button } from '@/components/ui/button';

interface Attempt {
  id: string;
  service_name: string;
  attempt: number;
  outcome: string;
  error?: string;
  duration_ms: number;
  created_at: string;
}

const outcomes: Record<string, { label: string; color: string }> = {
  sent: { label: 'Accepted', color: 'text-green-400' },
  provider_error: { label: 'Provider problem', color: 'text-yellow-400' },
  rejected: { label: 'Refused', color: 'text-red-400' },
  unconfirmed: { label: 'No answer', color: 'text-yellow-400' },
};

const notes: Record<string, string> = {
  retrying: 'No provider could take this email yet. LeapMailr will keep trying for about 5 hours.',
  unconfirmed: 'The connection dropped before the provider confirmed. It may have been delivered, so it was not sent again.',
};

/** Every try at delivering an email, including failover to backups. */
export function DeliveryAttempts({ status, scheduledAt, attempts, onCancel }: {
  status: string;
  scheduledAt?: string;
  attempts: Attempt[];
  onCancel: () => void;
}) {
  const canCancel = ['queued', 'scheduled', 'retrying'].includes(status);
  if (attempts.length === 0 && !canCancel) return null;
  const note = status === 'scheduled' && scheduledAt ? `Scheduled for ${new Date(scheduledAt).toLocaleString()}` : notes[status];

  return (
    <section aria-labelledby="attempts" className="rounded-3xl border border-border/70 bg-card/90 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="attempts" className="text-lg font-semibold">Delivery attempts</h2>
          {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
        </div>
        {canCancel && <Button variant="outline" onClick={onCancel}>Cancel this email</Button>}
      </div>
      {attempts.length > 0 && (
        <ol className="mt-4 divide-y divide-border/70">
          {attempts.map((a) => (
            <li key={a.id} className="grid gap-x-6 gap-y-1 py-3 text-sm sm:grid-cols-[11rem_10rem_9rem_1fr]">
              <time dateTime={a.created_at} className="text-muted-foreground">{new Date(a.created_at).toLocaleString()}</time>
              <span className="font-medium">{a.service_name}</span>
              <span className={outcomes[a.outcome]?.color}>{outcomes[a.outcome]?.label ?? a.outcome}</span>
              <span className="break-words text-muted-foreground">{a.error}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
