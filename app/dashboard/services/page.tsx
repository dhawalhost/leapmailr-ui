'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { EditEmailServiceModal } from '@/components/edit-email-service-modal';
import { EmailServiceModalNew } from '@/components/email-service-modal-new';
import { Confirm, type Question } from '@/components/modal';
import { Alerts } from '@/components/alerts';
import { GoogleNotice } from '@/components/google-notice';
import { Empty, Loading, PageHeader, rows } from '@/components/page';
import { ProviderLogo } from '@/components/provider-logo';
import { RowMenu } from '@/components/row-menu';
import { TestServiceModal } from '@/components/test-service-modal';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { emailServiceAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';
import { type EmailService, PROVIDER_METADATA } from '@/types/email-service';

export default function ProvidersPage() {
  const [services, setServices] = useState<EmailService[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<EmailService | null>(null);
  const [testing, setTesting] = useState<EmailService | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const act = useAction();
  const currentProject = useProjectStore((state) => state.currentProject);

  const load = useCallback(async () => {
    const ok = await act(async () => {
      const res = await emailServiceAPI.list(currentProject ? { project_id: currentProject.id } : {});
      setServices(res.data.services ?? []);
    }, 'Providers could not be loaded');
    if (!ok) setServices((s) => s ?? []);
  }, [act, currentProject]);

  useEffect(() => {
    void load();
  }, [load]);

  const makeMain = async (s: EmailService) => {
    if (await act(() => emailServiceAPI.setDefault(s.id), 'The main provider was not changed', `${s.name} is now the main provider`)) await load();
  };
  const remove = (s: EmailService) => setQuestion({
    title: `Delete ${s.name}?`,
    description: 'LeapMailr will stop using it and forget its login details. Emails already sent stay in your history.',
    action: 'Delete provider',
    run: async () => {
      if (await act(() => emailServiceAPI.delete(s.id), `${s.name} was not deleted`, `${s.name} was deleted`)) await load();
    },
  });

  const all = services ?? [];
  const main = all.filter((s) => s.is_default);
  const backups = all.filter((s) => !s.is_default && s.failover_priority > 0).sort((a, b) => a.failover_priority - b.failover_priority);
  const others = all.filter((s) => !s.is_default && s.failover_priority === 0);

  const row = (s: EmailService, position?: number) => (
    <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      {position !== undefined && <span className="w-5 text-center text-lg font-semibold tabular-nums text-muted-foreground">{position}</span>}
      <ProviderLogo provider={s.name} />
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate font-semibold">{s.name}</p>
        <p className="truncate text-[15px] text-muted-foreground">
          {PROVIDER_METADATA[s.provider]?.name ?? s.provider}{s.config_preview?.host ? ` at ${s.config_preview.host}` : ''}, sends as {s.from_email}
        </p>
        {s.sender_problem && (
          <p className="mt-1 break-words text-sm text-destructive">
            Can&apos;t send yet. {s.sender_problem}{s.sender_problem.includes('not verified') && <> <Link href="/dashboard/settings/domains" className="rounded font-medium underline">Verify the domain</Link></>}
          </p>
        )}
        {s.last_error && <p className="mt-1 break-words text-sm text-destructive">Last error: {s.last_error}</p>}
      </div>
      {s.status !== 'active' && <span className={`text-[15px] font-medium ${s.status === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>{s.status === 'error' ? 'Not working' : 'Turned off'}</span>}
      <div className="flex items-center gap-1">
        <Button variant="outline" size="sm" onClick={() => setTesting(s)}>Send a test</Button>
        <Button variant="outline" size="sm" onClick={() => setEditing(s)}>Edit</Button>
        <RowMenu label={`More for ${s.name}`} items={[
          ...(s.is_default ? [] : [{ name: 'Make main', run: () => void makeMain(s) }]),
          { name: 'Delete', danger: true, run: () => remove(s) },
        ]} />
      </div>
    </li>
  );

  return (
    <>
      <PageHeader title="Providers" description="LeapMailr tries these from the top. If one can't take an email, the next one gets it.">
        <Button onClick={() => setCreating(true)}><Plus aria-hidden />Add provider</Button>
      </PageHeader>
      <Suspense><GoogleNotice done="Gmail is connected. Send a test to see it work." /></Suspense>
      <Alerts kind="provider" />

      {!services ? <Loading label="Loading providers" /> : all.length === 0 ? (
        <Empty title="No providers yet">
          <p>Connect an account you already have with SendGrid, Amazon SES, Gmail or any SMTP server.</p>
          <Button onClick={() => setCreating(true)}>Add provider</Button>
        </Empty>
      ) : (
        <div className="space-y-8">
          <ol className={rows}>{[...main, ...backups].map((s, i) => row(s, i + 1))}</ol>
          {backups.length === 0 && (
            <p className="max-w-[65ch] text-muted-foreground">
              There is no backup yet, so email waits and retries if {main[0]?.name ?? 'your provider'} is down. {others.length > 0 ? 'Edit another provider to give it a place in the order.' : 'Add a second provider to cover it.'}
            </p>
          )}
          {others.length > 0 && (
            <section>
              <h2 className="mb-1 text-lg font-semibold">Not in the order</h2>
              <p className="mb-3 text-muted-foreground">Used only when you choose them for an email.</p>
              <ul className={rows}>{others.map((s) => row(s))}</ul>
            </section>
          )}
        </div>
      )}

      {creating && <EmailServiceModalNew onClose={() => setCreating(false)} onSaved={load} />}
      {editing && <EditEmailServiceModal service={editing} onClose={() => setEditing(null)} onSaved={load} />}
      {testing && <TestServiceModal service={testing} onClose={() => setTesting(null)} />}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
