'use client';

import Link from 'next/link';
import { TriangleAlert, X } from 'lucide-react';
import { shortTime } from '@/components/email-status';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { alertAPI } from '@/lib/api';
import { useAttention, type Alert } from '@/lib/attention';

const fix: Partial<Record<Alert['kind'], [href: string, label: string]>> = {
  provider: ['/dashboard/services', 'Check your providers'],
  form: ['/dashboard/inbox', 'Open your inbox'],
  forward: ['/dashboard/forms', 'See your forms'],
  sender: ['/dashboard/settings/domains', 'See your domains'],
};

function Fix({ kind }: { kind: Alert['kind'] }) {
  const link = fix[kind];
  return link && <Link href={link[0]} className="rounded font-medium text-primary hover:underline">{link[1]}</Link>;
}

/** Things that stopped working. A paused account stays until it is resumed. */
export function Alerts({ kind }: { kind?: Alert['kind'] }) {
  const { alerts, load } = useAttention();
  const act = useAction();
  const shown = alerts.filter((a) => !kind || a.kind === kind);
  if (shown.length === 0) return null;

  const dismiss = async (id: string) => {
    if (await act(() => alertAPI.dismiss(id), 'The alert was not dismissed')) await load();
  };

  return (
    <ul role="alert" className="mb-8 divide-y rounded-xl border border-destructive/40 bg-card">
      {shown.map((a) => (
        <li key={a.id} className="flex items-start gap-3 py-3 pl-4 pr-2">
          <TriangleAlert className="mt-1 h-[18px] w-[18px] shrink-0 text-destructive" strokeWidth={1.75} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{a.title}</p>
            <p className="break-words text-[15px] text-muted-foreground">{a.message}</p>
            <p className="mt-1 flex flex-wrap gap-x-3 text-[15px]">
              {kind !== a.kind && <Fix kind={a.kind} />}
              <span className="text-muted-foreground">Since {shortTime(a.created_at)}</span>
            </p>
          </div>
          {a.kind !== 'account' && <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Dismiss: ${a.title}`} onClick={() => dismiss(a.id)}><X /></Button>}
        </li>
      ))}
    </ul>
  );
}
