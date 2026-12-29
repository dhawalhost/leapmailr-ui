import Link from 'next/link';
import { EmailStatus, Route, shortTime, type Attempt } from '@/components/email-status';

export interface EmailRow {
  id: string;
  to_email: string;
  to_name?: string;
  subject?: string;
  status: string;
  error_message?: string;
  opened_at?: string | null;
  sent_at?: string | null;
  scheduled_at?: string | null;
  created_at: string;
  attempts?: Attempt[] | null;
}

/** Each row links to the email. On phones the route and time move under the subject. */
export function EmailTable({ emails, reason = false }: { emails: EmailRow[]; reason?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full table-fixed text-[15px]">
        <thead className="hidden border-b text-left text-sm text-muted-foreground md:table-header-group">
          <tr>
            <th className="px-4 py-2.5 font-medium">Email</th>
            <th className={`${reason ? "w-80" : "w-48"} px-4 py-2.5 font-medium`}>{reason ? 'Reason' : 'Route'}</th>
            <th className="w-36 px-4 py-2.5 font-medium">Status</th>
            <th className="w-40 px-4 py-2.5 text-right font-medium">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {emails.map((e) => (
            <tr key={e.id} className="relative transition-colors focus-within:bg-muted hover:bg-muted/60">
              <td className="px-4 py-3">
                <Link href={`/dashboard/emails/${e.id}`} className="block truncate font-medium outline-none after:absolute after:inset-0">{e.subject || 'No subject'}</Link>
                <span className="block truncate text-muted-foreground">{e.to_email}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm md:hidden">
                  <EmailStatus status={e.status} />
                  <span className="text-muted-foreground">{shortTime(e.scheduled_at && e.status === 'scheduled' ? e.scheduled_at : e.created_at)}</span>
                </span>
                {reason && <span className="mt-1 block truncate text-sm text-muted-foreground md:hidden">{e.error_message}</span>}
              </td>
              <td className="hidden px-4 py-3 md:table-cell">
                {reason ? <span className="line-clamp-2 text-sm text-muted-foreground" title={e.error_message}>{e.error_message || 'No reason given'}</span> : <Route attempts={e.attempts ?? []} status={e.status} />}
              </td>
              <td className="hidden px-4 py-3 md:table-cell">
                <EmailStatus status={e.status} />
                {e.opened_at && <span className="block pl-4 text-sm text-muted-foreground">Opened</span>}
              </td>
              <td className="hidden whitespace-nowrap px-4 py-3 text-right font-narrow text-muted-foreground md:table-cell">{shortTime(e.scheduled_at && e.status === 'scheduled' ? e.scheduled_at : e.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
